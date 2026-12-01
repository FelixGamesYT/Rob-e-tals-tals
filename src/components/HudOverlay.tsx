import { STRINGS } from '../game/localization';
import type { InteractTarget, Locale, VesperTone } from '../game/types';

interface HudOverlayProps {
  locale: Locale;
  sector: number;
  docsCount: number;
  hoverTarget: InteractTarget | null;
  dialogue: { text: string; tone: VesperTone } | null;
  muted: boolean;
  fullscreen: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onPause: () => void;
  onOpenRecords: () => void;
  onInteractClick: () => void;
}

export function HudOverlay({
  locale,
  sector,
  docsCount,
  hoverTarget,
  dialogue,
  muted,
  fullscreen,
  onToggleMute,
  onToggleFullscreen,
  onPause,
  onOpenRecords,
  onInteractClick,
}: HudOverlayProps) {
  const s = STRINGS[locale];
  const sectorName = s[`sector${sector}`] ?? s.sector1;
  const objective = s[`obj${sector}`] ?? s.obj1;
  const promptText = hoverTarget
    ? locale === 'pt-BR'
      ? hoverTarget.labelPt
      : hoverTarget.labelEn
    : '';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Top-Left Sector & Objective */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 max-w-sm bg-[#090e13]/82 border border-[#23333f] px-4 py-3 pointer-events-auto">
        <div className="font-mono-tech text-[11px] tracking-widest text-[#70a3b8] uppercase">
          {sectorName}
        </div>
        <div className="text-xs sm:text-sm text-[#dbe5ec] mt-1 leading-snug">
          {objective}
        </div>
        <button
          type="button"
          onClick={onOpenRecords}
          className="mt-2 text-[11px] font-mono-tech text-[#89a5b5] hover:text-[#e1edf2] underline underline-offset-4 cursor-pointer"
        >
          {s.records}: {docsCount} / 5
        </button>
      </div>

      {/* Top-Right Compact Utility Icon Controls */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="w-10 h-10 flex items-center justify-center bg-[#090e13]/85 hover:bg-[#131e28] border border-[#23333f] text-[#c7d6e0] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.8">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            {muted ? (
              <path d="M22 9l-6 6M16 9l6 6" />
            ) : (
              <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" />
            )}
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleFullscreen();
          }}
          className="w-10 h-10 flex items-center justify-center bg-[#090e13]/85 hover:bg-[#131e28] border border-[#23333f] text-[#c7d6e0] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.8">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Pause game"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="w-10 h-10 flex items-center justify-center bg-[#090e13]/85 hover:bg-[#131e28] border border-[#23333f] text-[#c7d6e0] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
            <rect x="6" y="5" width="4" height="14" />
            <rect x="14" y="5" width="4" height="14" />
          </svg>
        </button>
      </div>

      {/* Exact Center Reticle & Interact Prompt */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      >
        <div
          className={`w-1.5 h-1.5 rounded-full transition-transform ${
            hoverTarget ? 'scale-150 bg-[#7ed0e0]' : 'bg-[#d6e0e8]/75'
          }`}
        />
      </div>

      {promptText && (
        <button
          type="button"
          onClick={onInteractClick}
          className="fixed left-1/2 top-[54%] -translate-x-1/2 px-3.5 py-1.5 bg-[#090e13]/90 border border-[#3a6375] text-xs font-mono-tech text-[#d8eef5] pointer-events-auto cursor-pointer whitespace-nowrap"
        >
          {promptText}
        </button>
      )}

      {/* Bottom-Center V.E.S.P.E.R. Subtitle Band */}
      {dialogue && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 w-[min(680px,92vw)] bg-[#070b0f]/92 border border-[#2a404f] px-5 py-3 text-center">
          <p
            className={`text-sm leading-relaxed ${
              dialogue.tone === 'irritated'
                ? 'text-[#f0b4b4]'
                : dialogue.tone === 'curious'
                  ? 'text-[#bfe4ef]'
                  : 'text-[#d9e4ec]'
            }`}
          >
            {dialogue.text}
          </p>
        </div>
      )}
    </div>
  );
}
