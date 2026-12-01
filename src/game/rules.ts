import type { AABB, GameSettings, QualityProfile, SaveState } from './types';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.85,
  musicVolume: 0.7,
  sfxVolume: 0.85,
  voiceVolume: 0.9,
  quality: 'medium',
  renderScale: 0.85,
  shadows: true,
  effects: true,
  viewDistance: 48,
  sensitivity: 0.22,
  invertY: false,
  toggleSprint: false,
  reduceMotion: false,
  subtitles: true,
  textScale: 1.0,
  reduceFlashing: false,
  touchMode: 'auto',
  fullscreen: false,
  locale: 'pt-BR',
};

export function applyQualityPreset(
  settings: GameSettings,
  quality: QualityProfile,
): GameSettings {
  if (quality === 'low') {
    return {
      ...settings,
      quality,
      renderScale: 0.65,
      shadows: false,
      effects: false,
      viewDistance: 32,
    };
  }
  if (quality === 'high') {
    return {
      ...settings,
      quality,
      renderScale: 1.0,
      shadows: true,
      effects: true,
      viewDistance: 72,
    };
  }
  return {
    ...settings,
    quality: 'medium',
    renderScale: 0.85,
    shadows: true,
    effects: true,
    viewDistance: 48,
  };
}

export function createDefaultSave(): SaveState {
  return {
    sector: 1,
    playerX: 0,
    playerZ: -2.2,
    playerYaw: 0,
    solvedPuzzles: {},
    collectedDocs: [],
    cryoValves: {},
    spokenDialogues: [],
    elapsedSeconds: 0,
  };
}

export function parseSaveData(raw: string | null): SaveState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<SaveState>;
    if (
      typeof data.sector !== 'number' ||
      typeof data.playerX !== 'number' ||
      typeof data.playerZ !== 'number'
    ) {
      return null;
    }
    return {
      sector: Math.min(5, Math.max(1, Math.round(data.sector))),
      playerX: data.playerX,
      playerZ: data.playerZ,
      playerYaw: typeof data.playerYaw === 'number' ? data.playerYaw : 0,
      solvedPuzzles: data.solvedPuzzles ?? {},
      collectedDocs: Array.isArray(data.collectedDocs) ? data.collectedDocs : [],
      cryoValves: data.cryoValves ?? {},
      spokenDialogues: Array.isArray(data.spokenDialogues) ? data.spokenDialogues : [],
      elapsedSeconds: typeof data.elapsedSeconds === 'number' ? data.elapsedSeconds : 0,
    };
  } catch {
    return null;
  }
}

export function detectSector(z: number): number {
  if (z > -8) return 1;
  if (z > -22) return 2;
  if (z > -36) return 3;
  if (z > -50) return 4;
  return 5;
}

export function validateBreakerSequence(seq: number[]): boolean {
  return seq.length === 3 && seq[0] === 1 && seq[1] === 3 && seq[2] === 2;
}

export function validateKeypadCode(code: string): boolean {
  return code.trim() === '4729';
}

export function validateConduitOrder(order: string[]): boolean {
  return order.length === 3 && order[0] === 'B' && order[1] === 'A' && order[2] === 'C';
}

export function validateCoreChoice(choice: string): 'core_purge' | 'core_merge' | null {
  const clean = choice.trim().toUpperCase();
  if (clean === 'PURGE') return 'core_purge';
  if (clean === 'MERGE') return 'core_merge';
  return null;
}

/**
 * Resolves circle-vs-AABB collisions cleanly so the player slides smoothly along
 * walls and stops at locked bulkheads without ever tunneling or snagging.
 */
export function resolvePlayerCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: AABB[],
): { x: number; z: number } {
  let px = x;
  let pz = z;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      const closestX = Math.max(b.minX, Math.min(px, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(pz, b.maxZ));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          px += (dx / dist) * overlap;
          pz += (dz / dist) * overlap;
        } else {
          // Inside AABB fallback: push out along shortest axis
          const penLeft = Math.abs(px - b.minX);
          const penRight = Math.abs(b.maxX - px);
          const penTop = Math.abs(pz - b.minZ);
          const penBottom = Math.abs(b.maxZ - pz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) px = b.minX - radius;
          else if (minPen === penRight) px = b.maxX + radius;
          else if (minPen === penTop) pz = b.minZ - radius;
          else pz = b.maxZ + radius;
        }
      }
    }
  }
  return { x: px, z: pz };
}
