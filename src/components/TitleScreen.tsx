import type { Locale } from '../game/types';
import { STRINGS } from '../game/localization';

interface TitleScreenProps {
  locale: Locale;
  hasSave: boolean;
  fullscreen: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void;
  onOpenCredits: () => void;
}

export function TitleScreen({
  locale,
  hasSave,
  fullscreen,
  onStartNew,
  onContinue,
  onOpenSettings,
  onToggleFullscreen,
  onOpenCredits,
}: TitleScreenProps) {
  const s = STRINGS[locale];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-12 pointer-events-none bg-gradient-to-r from-[#06090d]/92 via-[#06090d]/45 to-transparent">
      <div className="my-auto max-w-md pointer-events-auto">
        <div className="mb-8">
          <svg
            viewBox="0 0 380 86"
            className="w-72 sm:w-88 h-auto mb-3"
            role="img"
            aria-label="COLD TRACE"
          >
            <g fill="none" stroke="#538ba1" strokeWidth="1.5">
              <circle cx="34" cy="43" r="22" />
              <circle cx="34" cy="43" r="10" stroke="#9ac8d9" />
              <line x1="34" y1="12" x2="34" y2="27" />
              <line x1="34" y1="59" x2="34" y2="74" />
              <line x1="3" y1="43" x2="18" y2="43" />
              <line x1="50" y1="43" x2="65" y2="43" />
            </g>
            <circle cx="34" cy="43" r="3.5" fill="#b83b3b" />
            <text
              x="80"
              y="46"
              fill="#e4edf2"
              fontFamily="Chakra Petch, sans-serif"
              fontSize="36"
              fontWeight="700"
              letterSpacing="5"
            >
              COLD TRACE
            </text>
            <line x1="80" y1="56" x2="364" y2="56" stroke="#2c4452" strokeWidth="1" />
            <text
              x="80"
              y="72"
              fill="#7ea3b5"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="11"
              letterSpacing="2.4"
            >
              {s.subtitle.toUpperCase()}
            </text>
          </svg>
        </div>

        <nav className="flex flex-col gap-2.5 max-w-xs" aria-label="Menu principal">
          <button
            type="button"
            data-start="true"
            onClick={onStartNew}
            className="w-full text-left px-5 py-3 bg-[#17333f] hover:bg-[#1e4352] border border-[#3e7287] text-[#eef5f8] font-display font-semibold tracking-wider text-base transition-colors cursor-pointer whitespace-nowrap"
          >
            {s.newGame}
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="w-full text-left px-5 py-2.5 bg-[#0f161d]/90 hover:bg-[#16222c] border border-[#2a3b47] text-[#d6e0e8] font-display font-medium tracking-wider text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {s.continueGame}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full text-left px-5 py-2.5 bg-[#0c1218]/85 hover:bg-[#15202a] border border-[#22303b] text-[#b8c7d2] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {s.settings}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="w-full text-left px-5 py-2.5 bg-[#0c1218]/85 hover:bg-[#15202a] border border-[#22303b] text-[#b8c7d2] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {fullscreen ? s.fullscreenOn : s.fullscreenOff}
          </button>

          <div className="flex items-center gap-4 pt-2 text-xs text-[#889ba8]">
            <button
              type="button"
              onClick={onOpenCredits}
              className="hover:text-[#d6e0e8] underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              {s.credits}
            </button>
            <span aria-hidden="true">·</span>
            <a
              href="/ColdTrace_Godot.zip"
              download="ColdTrace_Godot.zip"
              className="hover:text-[#d6e0e8] underline underline-offset-4 whitespace-nowrap"
            >
              {s.godotPackage}
            </a>
          </div>
        </nav>
      </div>

      <p className="text-xs font-mono-tech text-[#728594] tracking-wide">
        {s.controlHint}
      </p>
    </div>
  );
}
