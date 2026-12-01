import { useCallback, useEffect, useRef, useState } from 'react';
import { HudOverlay } from './components/HudOverlay';
import {
  CreditsModal,
  DocumentModal,
  EndingModal,
  PuzzleModal,
} from './components/InteractiveModals';
import { MobileControls } from './components/MobileControls';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { ColdAudioEngine } from './game/audio';
import { getDialogueLine } from './game/dialogue';
import { FacilityEngine } from './game/facilityScene';
import {
  DEFAULT_SETTINGS,
  applyQualityPreset,
  createDefaultSave,
  parseSaveData,
} from './game/rules';
import type {
  EndingId,
  GamePhase,
  GameSettings,
  InteractTarget,
  PuzzleId,
  SaveState,
  VesperTone,
} from './game/types';

const SETTINGS_KEY = 'cold_trace_settings_v1';
const SAVE_KEY = 'cold_trace_save_v1';

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage errors
  }
  const isTouch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  if (isTouch) {
    return applyQualityPreset(DEFAULT_SETTINGS, 'low');
  }
  return DEFAULT_SETTINGS;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FacilityEngine | null>(null);
  const audioRef = useRef<ColdAudioEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadInitialSettings());
  const [phase, setPhase] = useState<GamePhase>('title');
  const [saveData, setSaveData] = useState<SaveState>(() => {
    const parsed = parseSaveData(localStorage.getItem(SAVE_KEY));
    return parsed ?? createDefaultSave();
  });
  const [hasSave, setHasSave] = useState<boolean>(
    () => parseSaveData(localStorage.getItem(SAVE_KEY)) !== null,
  );

  const [sector, setSector] = useState(1);
  const [hoverTarget, setHoverTarget] = useState<InteractTarget | null>(null);
  const [dialogue, setDialogue] = useState<{ text: string; tone: VesperTone } | null>(null);
  const [muted, setMuted] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [activePuzzleId, setActivePuzzleId] = useState<PuzzleId | null>(null);
  const [endingId, setEndingId] = useState<EndingId | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900),
  );

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const saveRef = useRef(saveData);
  saveRef.current = saveData;
  const spokenSetRef = useRef<Set<string>>(new Set(saveData.spokenDialogues));
  const dialogueTimerRef = useRef<number>(0);
  const runStartTsRef = useRef<number>(performance.now());
  const accumulatedSecRef = useRef<number>(saveData.elapsedSeconds);

  // Sync body dataset state
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Persist settings & apply to audio + engine
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
    audioRef.current?.applySettings(settings);
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  // Track viewport touch layout
  useEffect(() => {
    const onResize = () => {
      setIsMobileViewport(
        'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900,
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const persistSave = useCallback((next: SaveState) => {
    saveRef.current = next;
    setSaveData(next);
    setHasSave(true);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const triggerDialogue = useCallback((id: string) => {
    if (spokenSetRef.current.has(id)) return;
    spokenSetRef.current.add(id);
    const line = getDialogueLine(id, settingsRef.current.locale);
    if (!line) return;
    audioRef.current?.playVesperTone(line.tone);
    if (settingsRef.current.subtitles) {
      setDialogue(line);
      clearTimeout(dialogueTimerRef.current);
      dialogueTimerRef.current = window.setTimeout(() => {
        setDialogue(null);
      }, 7500);
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen?.()
        .then(() => {
          setSettings((prev) => ({ ...prev, fullscreen: true }));
        })
        .catch(() => {
          setSettings((prev) => ({ ...prev, fullscreen: !prev.fullscreen }));
        });
    } else {
      document
        .exitFullscreen?.()
        .then(() => {
          setSettings((prev) => ({ ...prev, fullscreen: false }));
        })
        .catch(() => {
          setSettings((prev) => ({ ...prev, fullscreen: false }));
        });
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setSettings((prev) => (prev.fullscreen === active ? prev : { ...prev, fullscreen: active }));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const getOpenDoorsFromSave = (s: SaveState): string[] => {
    const open: string[] = [];
    if (s.solvedPuzzles.breaker_s1) open.push('door_s1');
    if (s.solvedPuzzles.keypad_s2) open.push('door_s2');
    if (s.solvedPuzzles.valves_s3) open.push('door_s3');
    if (s.solvedPuzzles.conduits_s4) open.push('door_s4');
    return open;
  };

  const startNewGame = useCallback(() => {
    audioRef.current?.unlock();
    const fresh = createDefaultSave();
    spokenSetRef.current = new Set();
    accumulatedSecRef.current = 0;
    runStartTsRef.current = performance.now();
    persistSave(fresh);
    setSector(1);
    setEndingId(null);
    setActiveDocId(null);
    setActivePuzzleId(null);
    setShowSettings(false);
    setShowCredits(false);
    engineRef.current?.spawnPlayer(fresh.playerX, fresh.playerZ, fresh.playerYaw, []);
    engineRef.current?.setUiBlocked(false);
    engineRef.current?.setPhase('playing');
    setPhase('playing');
    document.body.dataset.state = 'playing';
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    triggerDialogue('intro_wake');
  }, [persistSave, triggerDialogue]);

  const continueGame = useCallback(() => {
    audioRef.current?.unlock();
    const loaded = parseSaveData(localStorage.getItem(SAVE_KEY)) ?? createDefaultSave();
    spokenSetRef.current = new Set(loaded.spokenDialogues);
    accumulatedSecRef.current = loaded.elapsedSeconds;
    runStartTsRef.current = performance.now();
    setSaveData(loaded);
    saveRef.current = loaded;
    setSector(loaded.sector);
    setEndingId(null);
    setActiveDocId(null);
    setActivePuzzleId(null);
    engineRef.current?.spawnPlayer(
      loaded.playerX,
      loaded.playerZ,
      loaded.playerYaw,
      getOpenDoorsFromSave(loaded),
    );
    engineRef.current?.setUiBlocked(false);
    engineRef.current?.setPhase('playing');
    setPhase('playing');
    document.body.dataset.state = 'playing';
    audioRef.current?.setSectorAmbience(loaded.sector);
  }, []);

  const handleInteraction = useCallback(
    (target: InteractTarget) => {
      if (target.kind === 'document') {
        const current = saveRef.current;
        const docs = current.collectedDocs.includes(target.id)
          ? current.collectedDocs
          : [...current.collectedDocs, target.id];
        const snap = engineRef.current?.getPlayerSnapshot();
        persistSave({
          ...current,
          sector: snap?.sector ?? current.sector,
          playerX: snap?.x ?? current.playerX,
          playerZ: snap?.z ?? current.playerZ,
          playerYaw: snap?.yaw ?? current.playerYaw,
          collectedDocs: docs,
          spokenDialogues: Array.from(spokenSetRef.current),
          elapsedSeconds:
            accumulatedSecRef.current + (performance.now() - runStartTsRef.current) / 1000,
        });
        setActiveDocId(target.id);
        engineRef.current?.setUiBlocked(true);
      } else if (target.kind === 'valve') {
        const current = saveRef.current;
        if (current.cryoValves[target.id]) return;
        engineRef.current?.markValveVisual(target.id);
        audioRef.current?.playDoorOpen();
        const nextValves = { ...current.cryoValves, [target.id]: true };
        const solved = Object.keys(nextValves).length >= 3;
        const nextSolved = solved
          ? { ...current.solvedPuzzles, valves_s3: true }
          : current.solvedPuzzles;
        if (solved) {
          engineRef.current?.unlockDoor('door_s3');
          triggerDialogue('s3_stabilized');
        }
        const snap = engineRef.current?.getPlayerSnapshot();
        persistSave({
          ...current,
          sector: snap?.sector ?? current.sector,
          playerX: snap?.x ?? current.playerX,
          playerZ: snap?.z ?? current.playerZ,
          playerYaw: snap?.yaw ?? current.playerYaw,
          cryoValves: nextValves,
          solvedPuzzles: nextSolved,
          spokenDialogues: Array.from(spokenSetRef.current),
        });
      } else if (target.kind === 'puzzle') {
        setActivePuzzleId(target.id as PuzzleId);
        engineRef.current?.setUiBlocked(true);
      }
    },
    [persistSave, triggerDialogue],
  );

  // Mount Three.js engine once
  useEffect(() => {
    if (!mountRef.current) return;
    const audio = new ColdAudioEngine();
    audioRef.current = audio;

    const engine = new FacilityEngine(mountRef.current, audio, settingsRef.current, {
      onHoverTarget: (t) => setHoverTarget(t),
      onInteract: (t) => handleInteraction(t),
      onSectorChange: (sec) => {
        setSector(sec);
        const current = saveRef.current;
        const snap = engineRef.current?.getPlayerSnapshot();
        persistSave({
          ...current,
          sector: sec,
          playerX: snap?.x ?? current.playerX,
          playerZ: snap?.z ?? current.playerZ,
          playerYaw: snap?.yaw ?? current.playerYaw,
          spokenDialogues: Array.from(spokenSetRef.current),
        });
      },
      onDialogueEvent: (id) => triggerDialogue(id),
      onPauseRequest: () => {
        if (phaseRef.current === 'playing') {
          accumulatedSecRef.current += (performance.now() - runStartTsRef.current) / 1000;
          audio.setPaused(true);
          engine.setPhase('paused');
          setPhase('paused');
        }
      },
      onFullscreenRequest: () => toggleFullscreen(),
    });
    engineRef.current = engine;

    if (new URLSearchParams(window.location.search).get('autostart') === '1') {
      startNewGame();
    }

    return () => {
      clearTimeout(dialogueTimerRef.current);
      engine.dispose();
      audio.dispose();
    };
  }, [handleInteraction, persistSave, startNewGame, toggleFullscreen, triggerDialogue]);

  // Enter / Space starts from Title Screen (unless a modal is open)
  useEffect(() => {
    const onTitleKey = (e: KeyboardEvent) => {
      if (phase !== 'title' || showSettings || showCredits) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        startNewGame();
      }
    };
    window.addEventListener('keydown', onTitleKey);
    return () => window.removeEventListener('keydown', onTitleKey);
  }, [phase, showCredits, showSettings, startNewGame]);

  const handlePuzzleSolved = (resolvedId: string) => {
    audioRef.current?.playDoorOpen();
    setActivePuzzleId(null);
    engineRef.current?.setUiBlocked(false);

    if (resolvedId === 'core_purge' || resolvedId === 'core_merge') {
      const totalSec =
        accumulatedSecRef.current + (performance.now() - runStartTsRef.current) / 1000;
      accumulatedSecRef.current = totalSec;
      setEndingId(resolvedId);
      engineRef.current?.setPhase('gameover');
      setPhase('gameover');
      return;
    }

    const current = saveRef.current;
    const nextSolved = { ...current.solvedPuzzles, [resolvedId]: true };
    if (resolvedId === 'breaker_s1') {
      engineRef.current?.unlockDoor('door_s1');
      triggerDialogue('s1_power_on');
    } else if (resolvedId === 'keypad_s2') {
      engineRef.current?.unlockDoor('door_s2');
      triggerDialogue('s2_unlocked');
    } else if (resolvedId === 'conduits_s4') {
      engineRef.current?.unlockDoor('door_s4');
      triggerDialogue('s4_conduits_done');
    }

    const snap = engineRef.current?.getPlayerSnapshot();
    persistSave({
      ...current,
      sector: snap?.sector ?? current.sector,
      playerX: snap?.x ?? current.playerX,
      playerZ: snap?.z ?? current.playerZ,
      playerYaw: snap?.yaw ?? current.playerYaw,
      solvedPuzzles: nextSolved,
      spokenDialogues: Array.from(spokenSetRef.current),
    });
  };

  const resumeGame = () => {
    runStartTsRef.current = performance.now();
    audioRef.current?.setPaused(false);
    setShowSettings(false);
    engineRef.current?.setPhase('playing');
    setPhase('playing');
  };

  const returnToTitle = () => {
    audioRef.current?.setPaused(false);
    setShowSettings(false);
    setActiveDocId(null);
    setActivePuzzleId(null);
    setEndingId(null);
    setDialogue(null);
    engineRef.current?.setUiBlocked(false);
    engineRef.current?.setPhase('title');
    setPhase('title');
  };

  const showTouch =
    phase === 'playing' &&
    !activeDocId &&
    !activePuzzleId &&
    (settings.touchMode === 'on' || (settings.touchMode === 'auto' && isMobileViewport));

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#090d11]">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={mountRef}
        data-testid="facility-canvas-mount"
        className="fixed inset-0 z-0"
      />

      {phase === 'title' && (
        <TitleScreen
          locale={settings.locale}
          hasSave={hasSave}
          fullscreen={settings.fullscreen}
          onStartNew={startNewGame}
          onContinue={continueGame}
          onOpenSettings={() => setShowSettings(true)}
          onToggleFullscreen={toggleFullscreen}
          onOpenCredits={() => setShowCredits(true)}
        />
      )}

      {phase === 'playing' && (
        <HudOverlay
          locale={settings.locale}
          sector={sector}
          docsCount={saveData.collectedDocs.length}
          hoverTarget={hoverTarget}
          dialogue={dialogue}
          muted={muted}
          fullscreen={settings.fullscreen}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            audioRef.current?.setMuted(next);
          }}
          onToggleFullscreen={toggleFullscreen}
          onPause={() => {
            accumulatedSecRef.current += (performance.now() - runStartTsRef.current) / 1000;
            audioRef.current?.setPaused(true);
            engineRef.current?.setPhase('paused');
            setPhase('paused');
          }}
          onOpenRecords={() => {
            if (saveData.collectedDocs.length > 0) {
              setActiveDocId(saveData.collectedDocs[0]);
              engineRef.current?.setUiBlocked(true);
            }
          }}
          onInteractClick={() => engineRef.current?.triggerInteract()}
        />
      )}

      {showTouch && (
        <MobileControls
          locale={settings.locale}
          canInteract={Boolean(hoverTarget)}
          onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onLook={(dx, dy) => engineRef.current?.addTouchLook(dx, dy)}
          onSprintChange={(active) => engineRef.current?.setTouchSprint(active)}
          onInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {activeDocId && (
        <DocumentModal
          locale={settings.locale}
          activeDocId={activeDocId}
          collectedDocs={saveData.collectedDocs}
          onSelectDoc={(id) => setActiveDocId(id)}
          onClose={() => {
            setActiveDocId(null);
            engineRef.current?.setUiBlocked(false);
          }}
        />
      )}

      {activePuzzleId && (
        <PuzzleModal
          locale={settings.locale}
          puzzleId={activePuzzleId}
          onSolved={handlePuzzleSolved}
          onError={() => audioRef.current?.playAlarm()}
          onClose={() => {
            setActivePuzzleId(null);
            engineRef.current?.setUiBlocked(false);
          }}
        />
      )}

      {phase === 'paused' && !showSettings && (
        <PauseModal
          locale={settings.locale}
          fullscreen={settings.fullscreen}
          onResume={resumeGame}
          onOpenSettings={() => setShowSettings(true)}
          onToggleFullscreen={toggleFullscreen}
          onRestart={startNewGame}
          onReturnMenu={returnToTitle}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onToggleFullscreen={toggleFullscreen}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showCredits && (
        <CreditsModal
          locale={settings.locale}
          onClose={() => setShowCredits(false)}
        />
      )}

      {phase === 'gameover' && endingId && (
        <EndingModal
          locale={settings.locale}
          endingId={endingId}
          elapsedSeconds={accumulatedSecRef.current}
          docsCount={saveData.collectedDocs.length}
          puzzlesCount={Object.keys(saveData.solvedPuzzles).length}
          onPlayAgain={startNewGame}
          onReturnMenu={returnToTitle}
        />
      )}
    </main>
  );
}
