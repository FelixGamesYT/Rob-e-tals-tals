import { useState } from 'react';
import { DOCUMENTS, STRINGS } from '../game/localization';
import {
  validateBreakerSequence,
  validateConduitOrder,
  validateKeypadCode,
} from '../game/rules';
import type { EndingId, Locale, PuzzleId } from '../game/types';

export function DocumentModal({
  locale,
  activeDocId,
  collectedDocs,
  onSelectDoc,
  onClose,
}: {
  locale: Locale;
  activeDocId: string;
  collectedDocs: string[];
  onSelectDoc: (id: string) => void;
  onClose: () => void;
}) {
  const s = STRINGS[locale];
  const doc = DOCUMENTS[activeDocId] ?? DOCUMENTS.doc_01;
  const isPt = locale === 'pt-BR';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#04070a]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isPt ? doc.titlePt : doc.titleEn}
    >
      <div className="w-full max-w-2xl bg-[#0c1218] border border-[#2b3d4a] p-6">
        {collectedDocs.length > 1 && (
          <div className="flex flex-wrap gap-1.5 mb-4 pb-3 border-b border-[#1c2832]">
            {collectedDocs.map((id) => {
              const d = DOCUMENTS[id];
              if (!d) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectDoc(id)}
                  className={`px-2.5 py-1 text-xs font-mono-tech cursor-pointer ${
                    id === doc.id
                      ? 'bg-[#1a3c4a] text-[#f0f7fa] border border-[#447c92]'
                      : 'bg-[#101820] text-[#8da3b2] border border-[#22303c]'
                  }`}
                >
                  {id.toUpperCase()}
                </button>
              );
            })}
          </div>
        )}

        <div className="text-xs font-mono-tech text-[#7ea3b5] mb-1">
          {isPt ? doc.metaPt : doc.metaEn}
        </div>
        <h3 className="font-display text-xl font-semibold text-[#eaf2f6] mb-4">
          {isPt ? doc.titlePt : doc.titleEn}
        </h3>
        <p className="text-sm sm:text-base text-[#cbd7e0] leading-relaxed mb-6">
          {isPt ? doc.bodyPt : doc.bodyEn}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 bg-[#17333f] hover:bg-[#1e4352] border border-[#3e7287] text-sm text-[#eef5f8] cursor-pointer"
        >
          {s.close}
        </button>
      </div>
    </div>
  );
}

export function PuzzleModal({
  locale,
  puzzleId,
  onSolved,
  onError,
  onClose,
}: {
  locale: Locale;
  puzzleId: PuzzleId;
  onSolved: (resolvedId: string) => void;
  onError: () => void;
  onClose: () => void;
}) {
  const s = STRINGS[locale];
  const [breakerSeq, setBreakerSeq] = useState<number[]>([]);
  const [keypadVal, setKeypadVal] = useState('');
  const [conduitSeq, setConduitSeq] = useState<string[]>([]);
  const [errMsg, setErrMsg] = useState('');

  const handleBreakerClick = (num: number) => {
    setErrMsg('');
    const next = [...breakerSeq, num];
    setBreakerSeq(next);
    if (next.length === 3) {
      if (validateBreakerSequence(next)) {
        onSolved('breaker_s1');
      } else {
        onError();
        setErrMsg(s.invalidSeq);
        setBreakerSeq([]);
      }
    }
  };

  const handleKeypadSubmit = () => {
    if (validateKeypadCode(keypadVal)) {
      onSolved('keypad_s2');
    } else {
      onError();
      setErrMsg(s.invalidSeq);
      setKeypadVal('');
    }
  };

  const handleConduitClick = (bus: string) => {
    setErrMsg('');
    const next = [...conduitSeq, bus];
    setConduitSeq(next);
    if (next.length === 3) {
      if (validateConduitOrder(next)) {
        onSolved('conduits_s4');
      } else {
        onError();
        setErrMsg(s.invalidSeq);
        setConduitSeq([]);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#04070a]/85 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-[#0c1218] border border-[#2b3d4a] p-6">
        {puzzleId === 'breaker_s1' && (
          <>
            <h3 className="font-display text-lg font-semibold text-[#eaf2f6] mb-2">
              {s.breakerTitle}
            </h3>
            <p className="text-sm text-[#a6bac7] mb-5">{s.breakerDesc}</p>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleBreakerClick(n)}
                  className={`py-4 font-mono-tech text-lg font-semibold border cursor-pointer ${
                    breakerSeq.includes(n)
                      ? 'bg-[#1a434a] border-[#4ca0b5] text-[#eef8fa]'
                      : 'bg-[#111921] hover:bg-[#192530] border-[#2a3b47] text-[#cbd7e0]'
                  }`}
                >
                  SW-0{n}
                </button>
              ))}
            </div>
            <div className="text-xs font-mono-tech text-[#7ea3b5] mb-3">
              {breakerSeq.join(' → ') || '---'}
            </div>
          </>
        )}

        {puzzleId === 'keypad_s2' && (
          <>
            <h3 className="font-display text-lg font-semibold text-[#eaf2f6] mb-2">
              {s.keypadTitle}
            </h3>
            <p className="text-sm text-[#a6bac7] mb-4">{s.keypadDesc}</p>
            <div className="font-mono-tech text-2xl tracking-[0.4em] text-center py-3 mb-4 bg-[#070b0f] border border-[#23333f] text-[#84d2e3]">
              {keypadVal.padEnd(4, '·')}
            </div>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setErrMsg('');
                    if (k === 'C') setKeypadVal('');
                    else if (k === 'OK') handleKeypadSubmit();
                    else if (keypadVal.length < 4) setKeypadVal(keypadVal + k);
                  }}
                  className="py-2.5 bg-[#111921] hover:bg-[#1a2632] border border-[#293a46] font-mono-tech text-sm text-[#e1ebf0] cursor-pointer"
                >
                  {k}
                </button>
              ))}
            </div>
          </>
        )}

        {puzzleId === 'conduits_s4' && (
          <>
            <h3 className="font-display text-lg font-semibold text-[#eaf2f6] mb-2">
              {s.conduitTitle}
            </h3>
            <p className="text-sm text-[#a6bac7] mb-5">{s.conduitDesc}</p>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {['A', 'B', 'C'].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => handleConduitClick(b)}
                  className={`py-4 font-mono-tech text-lg font-semibold border cursor-pointer ${
                    conduitSeq.includes(b)
                      ? 'bg-[#1a434a] border-[#4ca0b5] text-[#eef8fa]'
                      : 'bg-[#111921] hover:bg-[#192530] border-[#2a3b47] text-[#cbd7e0]'
                  }`}
                >
                  BUS {b}
                </button>
              ))}
            </div>
            <div className="text-xs font-mono-tech text-[#7ea3b5] mb-3">
              {conduitSeq.join(' → ') || '---'}
            </div>
          </>
        )}

        {puzzleId === 'core_s5' && (
          <>
            <h3 className="font-display text-lg font-semibold text-[#eaf2f6] mb-2">
              {s.coreTitle}
            </h3>
            <p className="text-sm text-[#a6bac7] mb-5 leading-relaxed">{s.coreDesc}</p>
            <div className="flex flex-col gap-2.5 mb-4">
              <button
                type="button"
                onClick={() => onSolved('core_purge')}
                className="py-3 px-4 bg-[#4d1e1e] hover:bg-[#662727] border border-[#8f3939] text-[#fbeaea] text-sm font-medium cursor-pointer"
              >
                {s.corePurge}
              </button>
              <button
                type="button"
                onClick={() => onSolved('core_merge')}
                className="py-3 px-4 bg-[#17333f] hover:bg-[#1e4352] border border-[#3e7287] text-[#eef5f8] text-sm font-medium cursor-pointer"
              >
                {s.coreMerge}
              </button>
            </div>
          </>
        )}

        {errMsg && <p className="text-xs text-[#e08b8b] mb-3">{errMsg}</p>}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 bg-[#10171e] hover:bg-[#18222c] border border-[#243440] text-xs text-[#9cb0bd] cursor-pointer"
        >
          {s.cancel}
        </button>
      </div>
    </div>
  );
}

export function EndingModal({
  locale,
  endingId,
  elapsedSeconds,
  docsCount,
  puzzlesCount,
  onPlayAgain,
  onReturnMenu,
}: {
  locale: Locale;
  endingId: EndingId;
  elapsedSeconds: number;
  docsCount: number;
  puzzlesCount: number;
  onPlayAgain: () => void;
  onReturnMenu: () => void;
}) {
  const s = STRINGS[locale];
  const mins = Math.floor(elapsedSeconds / 60);
  const secs = Math.round(elapsedSeconds % 60);
  const formattedTime = `${mins}m ${String(secs).padStart(2, '0')}s`;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070a]/90 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-[#0c1218] border border-[#2b3d4a] p-7">
        <h2 className="font-display text-2xl font-semibold text-[#eaf2f6] mb-3">
          {endingId === 'core_purge' ? s.endingPurgeTitle : s.endingMergeTitle}
        </h2>
        <p className="text-sm text-[#c4d2dc] leading-relaxed mb-6">
          {endingId === 'core_purge' ? s.endingPurgeBody : s.endingMergeBody}
        </p>

        <div className="grid grid-cols-3 gap-3 mb-6 border-y border-[#1e2d38] py-4">
          <div>
            <div className="text-[11px] font-mono-tech text-[#7a96a8] uppercase">{s.timeLabel}</div>
            <div className="font-mono-tech text-lg text-[#e7f0f5]">{formattedTime}</div>
          </div>
          <div>
            <div className="text-[11px] font-mono-tech text-[#7a96a8] uppercase">{s.docsLabel}</div>
            <div className="font-mono-tech text-lg text-[#e7f0f5]">{docsCount} / 5</div>
          </div>
          <div>
            <div className="text-[11px] font-mono-tech text-[#7a96a8] uppercase">{s.puzzlesLabel}</div>
            <div className="font-mono-tech text-lg text-[#e7f0f5]">{puzzlesCount} / 4</div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 py-2.5 px-4 bg-[#17333f] hover:bg-[#1e4352] border border-[#3e7287] text-sm font-medium text-[#eef5f8] cursor-pointer"
          >
            {s.playAgain}
          </button>
          <button
            type="button"
            onClick={onReturnMenu}
            className="flex-1 py-2.5 px-4 bg-[#111921] hover:bg-[#18232e] border border-[#273845] text-sm text-[#cbd7e0] cursor-pointer"
          >
            {s.returnMenu}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CreditsModal({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const s = STRINGS[locale];
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070a]/85 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-[#0c1218] border border-[#2b3d4a] p-6">
        <h3 className="font-display text-lg font-semibold text-[#eaf2f6] mb-3">
          {s.creditsTitle}
        </h3>
        <p className="text-sm text-[#c1cfd9] leading-relaxed mb-5">{s.creditsBody}</p>
        <div className="flex flex-wrap gap-3 mb-5">
          <a
            href="/ColdTrace_Godot.zip"
            download="ColdTrace_Godot.zip"
            className="px-4 py-2 bg-[#17333f] hover:bg-[#1e4352] border border-[#3e7287] text-xs font-medium text-[#eef5f8]"
          >
            {s.downloadZip}
          </a>
          <a
            href="/README.md"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-[#111921] hover:bg-[#18232e] border border-[#273845] text-xs text-[#cbd7e0]"
          >
            {s.viewReadme}
          </a>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 bg-[#10171e] hover:bg-[#18222c] border border-[#243440] text-xs text-[#9cb0bd] cursor-pointer"
        >
          {s.close}
        </button>
      </div>
    </div>
  );
}
