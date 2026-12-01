import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ColdAudioEngine } from './audio';
import { createFacilityMaterials, type FacilityMaterials } from './materials';
import { detectSector, resolvePlayerCollisions } from './rules';
import type { AABB, GamePhase, GameSettings, InteractTarget } from './types';

interface DoorObject {
  id: string;
  mesh: THREE.Group;
  stripMat: THREE.MeshStandardMaterial;
  colliderIdx: number;
  baseCollider: AABB;
  isOpen: boolean;
  openProgress: number;
}

export interface FacilityCallbacks {
  onHoverTarget: (target: InteractTarget | null) => void;
  onInteract: (target: InteractTarget) => void;
  onSectorChange: (sector: number) => void;
  onDialogueEvent: (dialogueId: string) => void;
  onPauseRequest: () => void;
  onFullscreenRequest: () => void;
}

export class FacilityEngine {
  private container: HTMLElement;
  private audio: ColdAudioEngine;
  private callbacks: FacilityCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mats: FacilityMaterials;
  private pmremEnvTex: THREE.Texture;

  private playerSpot: THREE.SpotLight;
  private sectorLights: THREE.PointLight[] = [];
  private cctvHeads: THREE.Group[] = [];
  private coreRings: THREE.Mesh[] = [];
  private coreGroup: THREE.Group | null = null;
  private dustMesh: THREE.InstancedMesh | null = null;
  private dustData: { x: number; y: number; z: number; vy: number }[] = [];

  private wallColliders: AABB[] = [];
  private doors: Map<string, DoorObject> = new Map();
  private interactMeshes: THREE.Object3D[] = [];
  private interactMap: Map<THREE.Object3D, InteractTarget> = new Map();
  private valveMeshes: Map<string, THREE.Object3D> = new Map();

  private phase: GamePhase = 'title';
  private uiBlocked = false;
  private settings: GameSettings;

  // Player kinematics
  private playerX = 0;
  private playerZ = -2.2;
  private playerYaw = 0;
  private playerPitch = 0;
  private velX = 0;
  private velZ = 0;
  private bobTime = 0;
  private stepAccum = 0;
  private currentSector = 1;
  private secretTriggered = false;

  // Input states
  private keys = new Set<string>();
  private sprintToggled = false;
  private touchMove = { x: 0, y: 0 };
  private touchSprint = false;
  private dragLooking = false;
  private lastDrag = { x: 0, y: 0 };

  // Horror event timer
  private eventTimer = 10;
  private flickerLight: THREE.PointLight | null = null;
  private flickerTimer = 0;
  private flickerBaseIntensity = 1.4;

  // Loop & preallocated scratch
  private frameId = 0;
  private disposed = false;
  private lastTs = performance.now();
  private tourTime = 0;
  private raycaster = new THREE.Raycaster();
  private readonly _centerNdc = new THREE.Vector2(0, 0);
  private readonly _dummy = new THREE.Object3D();
  private readonly _fwd = new THREE.Vector3();
  private readonly _right = new THREE.Vector3();

  private hoveredTarget: InteractTarget | null = null;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    audio: ColdAudioEngine,
    initialSettings: GameSettings,
    callbacks: FacilityCallbacks,
  ) {
    this.container = container;
    this.audio = audio;
    this.settings = initialSettings;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && initialSettings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.applyRenderScale();

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070b0f);
    this.scene.fog = new THREE.FogExp2(0x070b0f, 0.045);

    this.camera = new THREE.PerspectiveCamera(
      72,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.08,
      initialSettings.viewDistance,
    );
    this.camera.rotation.order = 'YXZ';

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnvTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x6b8fa3, 0x161d22, 0.55);
    this.scene.add(hemi);

    const keyDir = new THREE.DirectionalLight(0xc2dce8, 0.45);
    keyDir.position.set(6, 12, -10);
    this.scene.add(keyDir);

    this.playerSpot = new THREE.SpotLight(0xd9eef5, 2.2, 18, Math.PI / 5, 0.55, 1.5);
    this.playerSpot.castShadow = !this.isSoftwareGl && initialSettings.shadows;
    this.playerSpot.shadow.mapSize.set(1024, 1024);
    this.playerSpot.shadow.bias = -0.0005;
    this.scene.add(this.playerSpot);
    this.scene.add(this.playerSpot.target);

    this.mats = createFacilityMaterials(
      this.renderer.capabilities.getMaxAnisotropy(),
      this.isSoftwareGl,
    );

    this.buildFacility();
    this.buildDustParticles();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastTs = performance.now();
    this.tick();
  }

  private applyRenderScale(): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
    } else {
      const cap = Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.setPixelRatio(Math.max(0.5, cap * this.settings.renderScale));
    }
  }

  public updateSettings(s: GameSettings): void {
    this.settings = s;
    this.applyRenderScale();
    this.camera.far = s.viewDistance;
    this.camera.updateProjectionMatrix();
    const shadowsOn = !this.isSoftwareGl && s.shadows;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.playerSpot.castShadow = shadowsOn;
    if (this.dustMesh) this.dustMesh.visible = s.effects;
    this.scene.fog = s.effects ? new THREE.FogExp2(0x070b0f, 0.045) : new THREE.FogExp2(0x070b0f, 0.018);
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase !== 'playing') {
      this.keys.clear();
      this.dragLooking = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public setUiBlocked(blocked: boolean): void {
    this.uiBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.dragLooking = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public spawnPlayer(x: number, z: number, yaw: number, openDoors: string[]): void {
    this.playerX = x;
    this.playerZ = z;
    this.playerYaw = yaw;
    this.playerPitch = 0;
    this.velX = 0;
    this.velZ = 0;
    this.currentSector = detectSector(z);
    this.secretTriggered = false;

    this.doors.forEach((d) => {
      const shouldOpen = openDoors.includes(d.id);
      d.isOpen = shouldOpen;
      d.openProgress = shouldOpen ? 1 : 0;
      d.mesh.position.y = shouldOpen ? 2.75 : 0;
      d.stripMat.emissive.setHex(shouldOpen ? 0x389c78 : 0xb82e2e);
      if (shouldOpen) {
        this.wallColliders[d.colliderIdx] = { minX: 999, maxX: 999, minZ: 999, maxZ: 999 };
      } else {
        this.wallColliders[d.colliderIdx] = { ...d.baseCollider };
      }
    });
  }

  public unlockDoor(doorId: string): void {
    const d = this.doors.get(doorId);
    if (!d || d.isOpen) return;
    d.isOpen = true;
    d.stripMat.emissive.setHex(0x389c78);
    this.wallColliders[d.colliderIdx] = { minX: 999, maxX: 999, minZ: 999, maxZ: 999 };
    this.audio.playDoorOpen();
  }

  public markValveVisual(valveId: string): void {
    const v = this.valveMeshes.get(valveId);
    if (v) {
      v.rotation.z += Math.PI * 0.5;
    }
  }

  public getPlayerSnapshot(): { x: number; z: number; yaw: number; sector: number } {
    return {
      x: Number(this.playerX.toFixed(2)),
      z: Number(this.playerZ.toFixed(2)),
      yaw: Number(this.playerYaw.toFixed(3)),
      sector: this.currentSector,
    };
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public addTouchLook(dx: number, dy: number): void {
    if (this.phase !== 'playing' || this.uiBlocked) return;
    const sens = this.settings.sensitivity * 0.012;
    const inv = this.settings.invertY ? -1 : 1;
    this.playerYaw -= dx * sens;
    this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens * inv, -1.32, 1.32);
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing' || this.uiBlocked) return;
    if (this.hoveredTarget) {
      this.audio.playInteract();
      this.callbacks.onInteract(this.hoveredTarget);
    }
  }

  private addWallBox(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    collide = true,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = h > 0.3 && y > 0.1;
    this.scene.add(mesh);
    if (collide) {
      this.wallColliders.push({
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
      });
    }
    return mesh;
  }

  private addDoorwayWall(
    cx: number,
    cy: number,
    cz: number,
    span: number,
    h: number,
    alongX: boolean,
  ): void {
    const doorW = 2.4;
    const sideW = (span - doorW) * 0.5;
    if (sideW <= 0.1) return;
    if (alongX) {
      this.addWallBox(cx - (doorW * 0.5 + sideW * 0.5), cy, cz, sideW, h, 0.32, this.mats.concrete);
      this.addWallBox(cx + (doorW * 0.5 + sideW * 0.5), cy, cz, sideW, h, 0.32, this.mats.concrete);
      this.addWallBox(cx, h - 0.5, cz, doorW, 1.0, 0.32, this.mats.concrete, false);
    } else {
      this.addWallBox(cx, cy, cz - (doorW * 0.5 + sideW * 0.5), 0.32, h, sideW, this.mats.concrete);
      this.addWallBox(cx, cy, cz + (doorW * 0.5 + sideW * 0.5), 0.32, h, sideW, this.mats.concrete);
      this.addWallBox(cx, h - 0.5, cz, 0.32, 1.0, doorW, this.mats.concrete, false);
    }
  }

  private addRoom(
    cx: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    openN: boolean,
    openS: boolean,
    openE = false,
    openW = false,
  ): void {
    this.addWallBox(cx, -0.1, cz, w, 0.2, d, this.mats.floor, false);
    this.addWallBox(cx, h + 0.1, cz, w, 0.2, d, this.mats.ceiling, false);
    // Overhead industrial pipes
    this.addWallBox(cx - w * 0.5 + 0.55, h - 0.22, cz, 0.18, 0.18, d - 0.4, this.mats.metal, false);
    this.addWallBox(cx + w * 0.5 - 0.55, h - 0.22, cz, 0.18, 0.18, d - 0.4, this.mats.metal, false);
    // Hazard floor threshold trim
    this.addWallBox(cx, 0.015, cz - d * 0.5 + 0.35, 2.5, 0.02, 0.28, this.mats.hazard, false);

    if (openN) this.addDoorwayWall(cx, h * 0.5, cz - d * 0.5, w, h, true);
    else this.addWallBox(cx, h * 0.5, cz - d * 0.5, w, h, 0.32, this.mats.concrete);

    if (openS) this.addDoorwayWall(cx, h * 0.5, cz + d * 0.5, w, h, true);
    else this.addWallBox(cx, h * 0.5, cz + d * 0.5, w, h, 0.32, this.mats.concrete);

    if (openW) this.addDoorwayWall(cx - w * 0.5, h * 0.5, cz, d, h, false);
    else this.addWallBox(cx - w * 0.5, h * 0.5, cz, 0.32, h, d, this.mats.concrete);

    if (openE) this.addDoorwayWall(cx + w * 0.5, h * 0.5, cz, d, h, false);
    else this.addWallBox(cx + w * 0.5, h * 0.5, cz, 0.32, h, d, this.mats.concrete);
  }

  private addBulkheadDoor(id: string, x: number, z: number): void {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.34, 2.8, 0.22), this.mats.metal);
    doorPanel.position.y = 1.4;
    group.add(doorPanel);

    const brace = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 0.28), this.mats.hazard);
    brace.position.y = 1.35;
    group.add(brace);

    const stripMat = new THREE.MeshStandardMaterial({
      color: 0x220d0d,
      emissive: 0xb82e2e,
      emissiveIntensity: 1.8,
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.26), stripMat);
    strip.position.y = 2.68;
    group.add(strip);

    this.scene.add(group);
    const baseCollider: AABB = { minX: x - 1.2, maxX: x + 1.2, minZ: z - 0.25, maxZ: z + 0.25 };
    const idx = this.wallColliders.length;
    this.wallColliders.push({ ...baseCollider });

    this.doors.set(id, {
      id,
      mesh: group,
      stripMat,
      colliderIdx: idx,
      baseCollider,
      isOpen: false,
      openProgress: 0,
    });
  }

  private registerInteractable(mesh: THREE.Object3D, target: InteractTarget): void {
    this.interactMeshes.push(mesh);
    this.interactMap.set(mesh, target);
  }

  private addDocumentProp(x: number, y: number, z: number, id: string, labelPt: string, labelEn: string): void {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.48), this.mats.emissiveCyan);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.54), this.mats.metal);
    tablet.position.y = -0.025;
    group.add(tablet, sheet);
    this.scene.add(group);
    this.registerInteractable(sheet, { kind: 'document', id, labelPt, labelEn });
  }

  private addStasisBed(x: number, z: number): void {
    const bed = new THREE.Group();
    bed.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2.2), this.mats.metal);
    base.position.y = 0.225;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 2.05), this.mats.industrialGreen);
    pad.position.y = 0.55;
    const headUnit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 0.35), this.mats.metal);
    headUnit.position.set(0, 0.65, -0.95);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.34, 0.04), this.mats.crtScreen);
    screen.position.set(0, 0.85, -0.76);
    bed.add(base, pad, headUnit, screen);
    this.scene.add(bed);
    this.wallColliders.push({ minX: x - 0.6, maxX: x + 0.6, minZ: z - 1.15, maxZ: z + 1.15 });
  }

  private addCryoTank(x: number, z: number, valveId: string, labelPt: string, labelEn: string): void {
    const tank = new THREE.Group();
    tank.position.set(x, 0, z);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.35, 16), this.mats.metal);
    plinth.position.y = 0.175;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 16), this.mats.emissiveCyan);
    core.position.y = 1.45;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.3, 18), this.mats.glass);
    tube.position.y = 1.48;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.3, 16), this.mats.metal);
    cap.position.y = 2.75;

    const valveBox = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), this.mats.emissiveGreen);
    valveBox.rotation.x = Math.PI * 0.5;
    valveBox.position.set(x > 0 ? -0.72 : 0.72, 1.2, 0);

    tank.add(plinth, core, tube, cap, valveBox);
    this.scene.add(tank);
    this.wallColliders.push({ minX: x - 0.8, maxX: x + 0.8, minZ: z - 0.8, maxZ: z + 0.8 });
    this.valveMeshes.set(valveId, valveBox);
    this.registerInteractable(valveBox, { kind: 'valve', id: valveId, labelPt, labelEn });
  }

  private addCCTV(x: number, y: number, z: number): void {
    const mount = new THREE.Group();
    mount.position.set(x, y, z);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.45), this.mats.metal);
    const head = new THREE.Group();
    head.position.set(0, -0.08, 0.2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.36), this.mats.metal);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), this.mats.emissiveRed);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.z = 0.2;
    head.add(body, lens);
    mount.add(arm, head);
    this.scene.add(mount);
    this.cctvHeads.push(head);
  }

  private addCoreMonolith(x: number, z: number): void {
    const core = new THREE.Group();
    core.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 0.5, 24), this.mats.metal);
    base.position.y = 0.25;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 4.4, 20), this.mats.coreCrystal);
    pillar.position.y = 2.4;

    const ringGeo = new THREE.TorusGeometry(1.35, 0.07, 10, 32);
    const ring1 = new THREE.Mesh(ringGeo, this.mats.metal);
    ring1.position.y = 2.5;
    const ring2 = new THREE.Mesh(ringGeo, this.mats.emissiveCyan);
    ring2.position.y = 2.5;
    ring2.rotation.x = Math.PI * 0.35;

    core.add(base, pillar, ring1, ring2);
    this.scene.add(core);
    this.coreGroup = core;
    this.coreRings.push(ring1, ring2);
    this.wallColliders.push({ minX: x - 1.7, maxX: x + 1.7, minZ: z - 1.7, maxZ: z + 1.7 });
  }

  private addSectorLight(x: number, y: number, z: number, color: number, intensity: number, dist: number): void {
    if (this.sectorLights.length >= 6) return; // Budget max 6 active point lights
    const l = new THREE.PointLight(color, intensity, dist, 1.6);
    l.position.set(x, y, z);
    this.scene.add(l);
    this.sectorLights.push(l);
  }

  private buildFacility(): void {
    // Sector 1: Containment (z = 0 to -8)
    this.addRoom(0, -4, 8, 3.6, 8, true, false);
    this.addSectorLight(0, 3.1, -4, 0xa8cde0, 1.5, 13);
    this.addStasisBed(-2.6, -4.4);
    this.addDocumentProp(-2.6, 0.68, -3.7, 'doc_01', '[E] Ler Memorando #01', '[E] Read Memo #01');

    const breakerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.9, 0.72), this.mats.industrialGreen);
    breakerPanel.position.set(3.7, 1.35, -4.6);
    const breakerLed = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.2), this.mats.emissiveRed);
    breakerLed.position.set(3.68, 1.65, -4.6);
    this.scene.add(breakerPanel, breakerLed);
    this.registerInteractable(breakerPanel, {
      kind: 'puzzle',
      id: 'breaker_s1',
      labelPt: '[E] Painel Elétrico (1-3-2)',
      labelEn: '[E] Breaker Panel (1-3-2)',
    });
    this.addBulkheadDoor('door_s1', 0, -8);

    // Sector 2: Observation Corridor (z = -8 to -22) + East Secret Server Alcove
    this.addRoom(0, -15, 7, 3.6, 14, true, true, true, false);
    this.addSectorLight(0, 3.1, -14, 0x8db8c7, 1.35, 14);
    this.addCCTV(-3.1, 3.1, -11);
    this.addCCTV(3.1, 3.1, -18.5);

    // Monitoring Desk in Sector 2
    this.addWallBox(-2.5, 0.45, -15, 1.1, 0.9, 2.4, this.mats.metal);
    const crt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.62), this.mats.crtScreen);
    crt.position.set(-2.6, 1.12, -15.4);
    this.scene.add(crt);
    this.addDocumentProp(-2.35, 0.93, -14.4, 'doc_02', '[E] Ler Registro de Turno', '[E] Read Shift Log');

    const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.16), this.mats.emissiveRed);
    keypad.position.set(1.75, 1.35, -21.75);
    this.scene.add(keypad);
    this.registerInteractable(keypad, {
      kind: 'puzzle',
      id: 'keypad_s2',
      labelPt: '[E] Teclado de Segurança',
      labelEn: '[E] Security Keypad',
    });
    this.addBulkheadDoor('door_s2', 0, -22);

    // Secret Server Room (East of Sector 2: center x=7, z=-15)
    this.addRoom(7, -15, 7, 3.6, 6, false, false, false, true);
    this.addSectorLight(7, 3.0, -15, 0x4ca69e, 1.2, 11);
    for (let i = 0; i < 3; i++) {
      const rz = -16.8 + i * 1.8;
      this.addWallBox(9.4, 1.2, rz, 0.75, 2.4, 1.1, this.mats.metal);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.14), this.mats.emissiveCyan);
      led.position.set(9.0, 1.4, rz);
      this.scene.add(led);
    }
    this.addWallBox(7.2, 0.45, -15, 0.8, 0.9, 0.8, this.mats.metal);
    this.addDocumentProp(7.2, 0.93, -15, 'doc_05', '[E] Acessar Arquivo 00-ARCHITECT', '[E] Access File 00-ARCHITECT');

    // Sector 3: Laboratories (z = -22 to -36)
    this.addRoom(0, -29, 11, 3.8, 14, true, true);
    this.addSectorLight(0, 3.2, -29, 0x7bc2bd, 1.45, 16);
    this.addCryoTank(-3.8, -26.5, 'valve_1', '[E] Estabilizar Válvula Criogênica A', '[E] Stabilize Cryo Valve A');
    this.addCryoTank(3.8, -29.0, 'valve_2', '[E] Estabilizar Válvula Criogênica B', '[E] Stabilize Cryo Valve B');
    this.addCryoTank(-3.8, -32.0, 'valve_3', '[E] Estabilizar Válvula Criogênica C', '[E] Stabilize Cryo Valve C');
    this.addWallBox(0, 0.45, -29, 1.6, 0.9, 1.0, this.mats.metal);
    this.addDocumentProp(0, 0.93, -29, 'doc_03', '[E] Ler Relatório Criogênico', '[E] Read Cryogenic Report');
    this.addBulkheadDoor('door_s3', 0, -36);

    // Sector 4: Maintenance (z = -36 to -50)
    this.addRoom(0, -43, 9, 4.0, 14, true, true);
    this.addSectorLight(0, 3.4, -43, 0xd18a52, 1.3, 15);
    this.addWallBox(-3.4, 0.45, -43, 0.9, 0.9, 1.2, this.mats.metal);
    this.addDocumentProp(-3.4, 0.93, -43, 'doc_04', '[E] Ler Ordem de Evacuação', '[E] Read Evacuation Order');

    const conduitPanel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.1, 1.2), this.mats.industrialGreen);
    conduitPanel.position.set(4.15, 1.35, -43);
    const conduitStrip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.8), this.mats.emissiveCyan);
    conduitStrip.position.set(4.12, 1.75, -43);
    this.scene.add(conduitPanel, conduitStrip);
    this.registerInteractable(conduitPanel, {
      kind: 'puzzle',
      id: 'conduits_s4',
      labelPt: '[E] Painel de Barramentos (B-A-C)',
      labelEn: '[E] Conduit Bus Panel (B-A-C)',
    });
    this.addBulkheadDoor('door_s4', 0, -50);

    // Sector 5: Central Core (z = -50 to -64)
    this.addRoom(0, -57, 12, 4.8, 14, false, true);
    this.addSectorLight(0, 3.8, -57, 0x4dbbd4, 1.9, 18);
    this.addCoreMonolith(0, -59.5);

    const coreConsole = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 0.72), this.mats.metal);
    coreConsole.position.set(0, 0.525, -56.0);
    const coreScreen = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.08), this.mats.crtScreen);
    coreScreen.position.set(0, 1.08, -55.75);
    coreScreen.rotation.x = -0.35;
    this.scene.add(coreConsole, coreScreen);
    this.wallColliders.push({ minX: -0.75, maxX: 0.75, minZ: -56.4, maxZ: -55.6 });
    this.registerInteractable(coreConsole, {
      kind: 'puzzle',
      id: 'core_s5',
      labelPt: '[E] Terminal do Núcleo Central',
      labelEn: '[E] Central Core Terminal',
    });
  }

  private buildDustParticles(): void {
    const count = 90;
    const geo = new THREE.BoxGeometry(0.03, 0.03, 0.03);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x9fc6d6,
      transparent: true,
      opacity: 0.38,
    });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      this.dustData.push({
        x: (Math.random() - 0.5) * 8,
        y: 0.3 + Math.random() * 3.0,
        z: -2 - Math.random() * 60,
        vy: 0.08 + Math.random() * 0.14,
      });
    }
    this.scene.add(inst);
    this.dustMesh = inst;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('mousemove', this.onMouseMove);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();
    if (e.code === 'F11') {
      e.preventDefault();
      this.callbacks.onFullscreenRequest();
      return;
    }
    if (this.phase !== 'playing') return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!this.uiBlocked) {
        e.preventDefault();
        this.callbacks.onPauseRequest();
      }
      return;
    }
    if (this.uiBlocked) return;
    if (e.code === 'KeyE') {
      this.triggerInteract();
      return;
    }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && this.settings.toggleSprint) {
      this.sprintToggled = !this.sprintToggled;
    }
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.dragLooking = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.phase !== 'playing' || this.uiBlocked) return;
    if (e.pointerType === 'mouse') {
      this.dragLooking = true;
      this.lastDrag.x = e.clientX;
      this.lastDrag.y = e.clientY;
      if (document.pointerLockElement !== this.renderer.domElement) {
        this.renderer.domElement.requestPointerLock?.();
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragLooking || this.phase !== 'playing' || this.uiBlocked) return;
    if (document.pointerLockElement === this.renderer.domElement) return;
    const dx = e.clientX - this.lastDrag.x;
    const dy = e.clientY - this.lastDrag.y;
    this.lastDrag.x = e.clientX;
    this.lastDrag.y = e.clientY;
    this.addTouchLook(dx, dy);
  };

  private onPointerUp = (): void => {
    this.dragLooking = false;
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing' || this.uiBlocked) return;
    if (document.pointerLockElement !== this.renderer.domElement) return;
    this.addTouchLook(e.movementX, e.movementY);
  };

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTs) / 1000, 0.05);
    this.lastTs = now;

    this.updateScene(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateScene(dt: number): void {
    // Animate Core monolith rings
    for (let i = 0; i < this.coreRings.length; i++) {
      this.coreRings[i].rotation.y += dt * (i === 0 ? 0.55 : -0.75);
      this.coreRings[i].rotation.x += dt * 0.22;
    }

    // Animate doors sliding smoothly
    this.doors.forEach((d) => {
      if (d.isOpen && d.openProgress < 1) {
        d.openProgress = Math.min(1, d.openProgress + dt * 1.6);
        d.mesh.position.y = d.openProgress * 2.75;
      }
    });

    // Dust particle drift (zero GC)
    if (this.dustMesh && this.dustMesh.visible) {
      for (let i = 0; i < this.dustData.length; i++) {
        const p = this.dustData[i];
        p.y += p.vy * dt;
        if (p.y > 3.4) p.y = 0.25;
        this._dummy.position.set(p.x, p.y, p.z);
        this._dummy.updateMatrix();
        this.dustMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.dustMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.phase === 'title') {
      this.tourTime += dt;
      this.camera.position.set(
        Math.sin(this.tourTime * 0.28) * 1.4,
        2.1 + Math.sin(this.tourTime * 0.4) * 0.12,
        -52.2 + Math.cos(this.tourTime * 0.22) * 1.2,
      );
      if (this.coreGroup) {
        this.camera.lookAt(0, 2.2, -59.5);
      }
      this.playerSpot.position.copy(this.camera.position);
      this.playerSpot.target.position.set(0, 2.0, -59.5);
      return;
    }

    if (this.phase !== 'playing') return;

    // Update CCTV heads subtly tracking player
    for (let i = 0; i < this.cctvHeads.length; i++) {
      this.cctvHeads[i].lookAt(this.playerX, 1.5, this.playerZ);
    }

    // Horror events
    this.eventTimer -= dt;
    if (this.eventTimer <= 0) {
      this.eventTimer = 11 + Math.random() * 10;
      const roll = Math.floor(Math.random() * 3);
      if (roll === 0 && !this.settings.reduceFlashing && this.sectorLights.length > 0) {
        const l = this.sectorLights[Math.floor(Math.random() * this.sectorLights.length)];
        this.flickerLight = l;
        this.flickerBaseIntensity = l.intensity;
        this.flickerTimer = 0.55;
      } else if (roll === 1) {
        this.audio.playSteamHiss();
      } else {
        this.audio.triggerSilenceCut(1.5);
      }
    }
    if (this.flickerLight && this.flickerTimer > 0) {
      this.flickerTimer -= dt;
      this.flickerLight.intensity =
        this.flickerTimer <= 0
          ? this.flickerBaseIntensity
          : Math.random() > 0.45
            ? this.flickerBaseIntensity * 0.15
            : this.flickerBaseIntensity;
    }

    if (!this.uiBlocked) {
      // Movement input
      let fwd = 0;
      let strafe = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;

      if (Math.hypot(this.touchMove.x, this.touchMove.y) > 0.08) {
        strafe += this.touchMove.x;
        fwd -= this.touchMove.y;
      }

      const len = Math.hypot(fwd, strafe);
      if (len > 1) {
        fwd /= len;
        strafe /= len;
      }

      const sprinting =
        this.touchSprint ||
        (this.settings.toggleSprint
          ? this.sprintToggled
          : this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'));
      const targetSpeed = sprinting && len > 0.1 ? 6.0 : 3.8;

      this._fwd.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
      this._right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

      const targetVx = (this._fwd.x * fwd + this._right.x * strafe) * targetSpeed;
      const targetVz = (this._fwd.z * fwd + this._right.z * strafe) * targetSpeed;
      const damp = 1 - Math.exp(-12 * dt);
      this.velX += (targetVx - this.velX) * damp;
      this.velZ += (targetVz - this.velZ) * damp;

      const resolved = resolvePlayerCollisions(
        this.playerX + this.velX * dt,
        this.playerZ + this.velZ * dt,
        0.38,
        this.wallColliders,
      );
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      const horizSpeed = Math.hypot(this.velX, this.velZ);
      if (horizSpeed > 0.45) {
        this.stepAccum += horizSpeed * dt;
        const stepDist = sprinting ? 1.55 : 1.85;
        if (this.stepAccum >= stepDist) {
          this.stepAccum = 0;
          this.audio.playFootstep(sprinting);
        }
        if (!this.settings.reduceMotion) {
          this.bobTime += dt * (sprinting ? 11 : 7.5);
        }
      }

      // Sector & secret room detection
      const newSec = detectSector(this.playerZ);
      if (newSec !== this.currentSector) {
        this.currentSector = newSec;
        this.audio.setSectorAmbience(newSec);
        this.callbacks.onSectorChange(newSec);
        if (newSec >= 2 && newSec <= 5) {
          this.callbacks.onDialogueEvent(`s${newSec}_enter`);
        }
      }
      if (!this.secretTriggered && this.playerX > 4.6 && this.playerZ < -12 && this.playerZ > -18) {
        this.secretTriggered = true;
        this.callbacks.onDialogueEvent('secret_found');
      }
    }

    // Update camera & flashlight
    const bobOffset =
      !this.settings.reduceMotion && Math.hypot(this.velX, this.velZ) > 0.45
        ? Math.sin(this.bobTime) * 0.035
        : 0;
    this.camera.position.set(this.playerX, 1.65 + bobOffset, this.playerZ);
    this.camera.rotation.set(this.playerPitch, this.playerYaw, 0, 'YXZ');

    this.playerSpot.position.copy(this.camera.position);
    this._fwd.set(0, 0, -1).applyEuler(this.camera.rotation);
    this.playerSpot.target.position
      .copy(this.camera.position)
      .addScaledVector(this._fwd, 5);

    // Interaction raycast (strictly against small interactMeshes list)
    this.raycaster.setFromCamera(this._centerNdc, this.camera);
    this.raycaster.far = 3.4;
    const hits = this.raycaster.intersectObjects(this.interactMeshes, false);
    const hitTarget = hits.length > 0 ? this.interactMap.get(hits[0].object) ?? null : null;
    if (hitTarget !== this.hoveredTarget) {
      this.hoveredTarget = hitTarget;
      this.callbacks.onHoverTarget(hitTarget);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('mousemove', this.onMouseMove);

    this.mats.dispose();
    this.pmremEnvTex.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
    this.renderer.dispose();
    if (el.parentElement) el.parentElement.removeChild(el);
  }
}
