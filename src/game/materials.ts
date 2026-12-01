import * as THREE from 'three';

function makeCanvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  size = 256,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
  anisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export interface FacilityMaterials {
  concrete: THREE.MeshStandardMaterial;
  floor: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  industrialGreen: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  crtScreen: THREE.MeshStandardMaterial;
  coreCrystal: THREE.MeshStandardMaterial;
  emissiveCyan: THREE.MeshStandardMaterial;
  emissiveRed: THREE.MeshStandardMaterial;
  emissiveGreen: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createFacilityMaterials(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): FacilityMaterials {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  const concreteColor = makeCanvasTexture(
    (ctx, s) => {
      ctx.fillStyle = '#2b3238';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2200; i++) {
        const v = 34 + Math.floor(Math.random() * 26);
        ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 3, 3);
      }
      ctx.strokeStyle = 'rgba(10,14,18,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, s - 2, s - 2);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.5);
      ctx.lineTo(s, s * 0.5);
      ctx.stroke();
    },
    256,
    3,
    2,
    true,
    aniso,
  );

  const concreteBump = makeCanvasTexture(
    (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2000; i++) {
        const g = 90 + Math.floor(Math.random() * 80);
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
      }
    },
    256,
    3,
    2,
    false,
    aniso,
  );

  const floorColor = makeCanvasTexture(
    (ctx, s) => {
      ctx.fillStyle = '#181e24';
      ctx.fillRect(0, 0, s, s);
      const step = s / 4;
      ctx.strokeStyle = '#0d1216';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * step, 0);
        ctx.lineTo(i * step, s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * step);
        ctx.lineTo(s, i * step);
        ctx.stroke();
      }
      for (let i = 0; i < 900; i++) {
        const v = 20 + Math.floor(Math.random() * 18);
        ctx.fillStyle = `rgba(${v},${v + 5},${v + 8},0.65)`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
      }
    },
    256,
    6,
    14,
    true,
    aniso,
  );

  const metalTex = makeCanvasTexture(
    (ctx, s) => {
      ctx.fillStyle = '#252f38';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 2) {
        const c = 32 + Math.floor(Math.random() * 14);
        ctx.fillStyle = `rgb(${c},${c + 6},${c + 12})`;
        ctx.fillRect(0, y, s, 1);
      }
      ctx.fillStyle = 'rgba(180,205,220,0.16)';
      for (let x = 16; x < s; x += 64) {
        ctx.fillRect(x, 12, 4, 4);
        ctx.fillRect(x, s - 16, 4, 4);
      }
    },
    256,
    1,
    1,
    true,
    aniso,
  );

  const hazardTex = makeCanvasTexture(
    (ctx, s) => {
      ctx.fillStyle = '#1c2126';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#8b6a24';
      for (let i = -s; i < s * 2; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 16, 0);
        ctx.lineTo(i - 16, s);
        ctx.lineTo(i - 32, s);
        ctx.closePath();
        ctx.fill();
      }
    },
    128,
    4,
    1,
    true,
    aniso,
  );

  const crtTex = makeCanvasTexture(
    (ctx, s) => {
      ctx.fillStyle = '#09181d';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#3ea8b8';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('V.E.S.P.E.R. // OK', 18, 46);
      ctx.fillStyle = '#256c78';
      for (let y = 70; y < s - 24; y += 18) {
        ctx.fillRect(18, y, 60 + Math.random() * 140, 6);
      }
    },
    256,
    1,
    1,
    true,
    aniso,
  );

  const concrete = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: concreteColor,
    bumpMap: concreteBump,
    bumpScale: 0.035,
    roughness: 0.9,
    metalness: 0.05,
  });

  const floor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorColor,
    bumpMap: concreteBump,
    bumpScale: 0.02,
    roughness: 0.72,
    metalness: 0.22,
  });

  const ceiling = new THREE.MeshStandardMaterial({
    color: 0x1b2228,
    roughness: 0.85,
    metalness: 0.15,
  });

  const metal = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: metalTex,
    roughness: 0.38,
    metalness: 0.72,
  });

  const industrialGreen = new THREE.MeshStandardMaterial({
    color: 0x2a403a,
    roughness: 0.62,
    metalness: 0.28,
  });

  const hazard = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: hazardTex,
    roughness: 0.68,
    metalness: 0.2,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x8cc3d4,
    roughness: 0.08,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.85,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 1.0,
    ior: 1.5,
    thickness: 0.4,
    depthWrite: false,
  });

  const crtScreen = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: crtTex,
    emissive: 0x2c7f8f,
    emissiveMap: crtTex,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.1,
  });

  const coreCrystal = new THREE.MeshStandardMaterial({
    color: 0x18343d,
    emissive: 0x2c8da1,
    emissiveIntensity: 1.65,
    roughness: 0.18,
    metalness: 0.65,
  });

  const emissiveCyan = new THREE.MeshStandardMaterial({
    color: 0x19353f,
    emissive: 0x4aa8bd,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });

  const emissiveRed = new THREE.MeshStandardMaterial({
    color: 0x3b1214,
    emissive: 0xb82e2e,
    emissiveIntensity: 1.6,
    roughness: 0.3,
  });

  const emissiveGreen = new THREE.MeshStandardMaterial({
    color: 0x16382b,
    emissive: 0x389c78,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  const allMaterials = [
    concrete,
    floor,
    ceiling,
    metal,
    industrialGreen,
    hazard,
    glass,
    crtScreen,
    coreCrystal,
    emissiveCyan,
    emissiveRed,
    emissiveGreen,
  ];
  const allTextures = [concreteColor, concreteBump, floorColor, metalTex, hazardTex, crtTex];

  return {
    concrete,
    floor,
    ceiling,
    metal,
    industrialGreen,
    hazard,
    glass,
    crtScreen,
    coreCrystal,
    emissiveCyan,
    emissiveRed,
    emissiveGreen,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
