export type Locale = 'pt-BR' | 'en';
export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type QualityProfile = 'low' | 'medium' | 'high';
export type TouchMode = 'auto' | 'on' | 'off';
export type VesperTone = 'calm' | 'manipulative' | 'curious' | 'irritated';

export type PuzzleId = 'breaker_s1' | 'keypad_s2' | 'conduits_s4' | 'core_s5';
export type EndingId = 'core_purge' | 'core_merge';

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  quality: QualityProfile;
  renderScale: number;
  shadows: boolean;
  effects: boolean;
  viewDistance: number;
  sensitivity: number;
  invertY: boolean;
  toggleSprint: boolean;
  reduceMotion: boolean;
  subtitles: boolean;
  textScale: number;
  reduceFlashing: boolean;
  touchMode: TouchMode;
  fullscreen: boolean;
  locale: Locale;
}

export interface SaveState {
  sector: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  solvedPuzzles: Record<string, boolean>;
  collectedDocs: string[];
  cryoValves: Record<string, boolean>;
  spokenDialogues: string[];
  elapsedSeconds: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface InteractTarget {
  kind: 'puzzle' | 'document' | 'valve';
  id: string;
  labelPt: string;
  labelEn: string;
}

export interface DocumentEntry {
  id: string;
  sector: number;
  titlePt: string;
  titleEn: string;
  metaPt: string;
  metaEn: string;
  bodyPt: string;
  bodyEn: string;
}
