import { useState } from 'react';
import { STRINGS } from '../game/localization';
import type { Locale } from '../game/types';

interface PauseModalProps {
  locale: Locale;
  fullscreen: boolean;
  onResume: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void;
  onRestart: () => void;
  onReturnMenu: () => void;
}

export function PauseModal({
  locale,
  fullscreen,
  onResume,
  onOpenSettings,
  onToggleFullscreen,
  onRestart,
  onReturnMenu,
}: PauseModalProps) {
  const [confirmKind, setConfirmKind] = useState<'restart' | 'menu' | null>(null);
  const s = STRINGS[locale];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#04070a]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={s.pauseTitle}
    >
      <div className="w-full max-w-sm bg-[#0c1218] border border-[#2b3d4a] p-6">
        <h2 className="font-display text-lg font-semibold tracking-wider text-[#eaf2f6] uppercase text-center mb-5">
          {s.pauseTitle}
        </h2>

        {confirmKind === null ? (
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 px-4 bg-[#17333f] hover:bg-[#1e4352] border border-[#3e7287] text-[#eef5f8] font-medium text-sm cursor-pointer"
            >
              {s.resume}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full py-2.5 px-4 bg-[#111921] hover:bg-[#18232e] border border-[#273845] text-[#cbd7e0] text-sm cursor-pointer"
            >
              {s.settings}
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="w-full py-2.5 px-4 bg-[#111921] hover:bg-[#18232e] border border-[#273845] text-[#cbd7e0] text-sm cursor-pointer"
            >
              {fullscreen ? s.fullscreenOn : s.fullscreenOff}
            </button>
            <button
              type="button"
              onClick={() => setConfirmKind('restart')}
              className="w-full py-2.5 px-4 bg-[#111921] hover:bg-[#23191c] border border-[#3a2a2d] text-[#d6b4b4] text-sm cursor-pointer"
            >
              {s.restart}
            </button>
            <button
              type="button"
              onClick={() => setConfirmKind('menu')}
              className="w-full py-2.5 px-4 bg-[#111921] hover:bg-[#18232e] border border-[#273845] text-[#9fb1be] text-sm cursor-pointer"
            >
              {s.returnMenu}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-[#d1dde6] text-center leading-relaxed">
              {confirmKind === 'restart' ? s.confirmRestart : s.confirmMenu}
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const act = confirmKind;
                  setConfirmKind(null);
                  if (act === 'restart') onRestart();
                  else onReturnMenu();
                }}
                className="flex-1 py-2.5 px-4 bg-[#612222] hover:bg-[#782b2b] border border-[#943a3a] text-[#faeaea] text-sm font-medium cursor-pointer"
              >
                {s.confirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmKind(null)}
                className="flex-1 py-2.5 px-4 bg-[#111921] hover:bg-[#192530] border border-[#2a3b47] text-[#d6e0e8] text-sm cursor-pointer"
              >
                {s.cancel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
