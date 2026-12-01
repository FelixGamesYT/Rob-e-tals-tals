import { useRef, useState } from 'react';
import type { Locale } from '../game/types';

interface MobileControlsProps {
  locale: Locale;
  canInteract: boolean;
  onMove: (x: number, y: number) => void;
  onLook: (dx: number, dy: number) => void;
  onSprintChange: (active: boolean) => void;
  onInteract: () => void;
}

export function MobileControls({
  locale,
  canInteract,
  onMove,
  onLook,
  onSprintChange,
  onInteract,
}: MobileControlsProps) {
  const [sprintOn, setSprintOn] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const moveOrigin = useRef<{ id: number; x: number; y: number } | null>(null);
  const lookTouch = useRef<{ id: number; x: number; y: number } | null>(null);

  return (
    <div className="fixed inset-0 z-15 pointer-events-none select-none">
      {/* Left Virtual Stick */}
      <div
        className="absolute bottom-6 left-5 w-32 h-32 rounded-full bg-[#090e13]/70 border border-[#2d4454] pointer-events-auto touch-none flex items-center justify-center"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          moveOrigin.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!moveOrigin.current || moveOrigin.current.id !== e.pointerId) return;
          const dx = e.clientX - moveOrigin.current.x;
          const dy = e.clientY - moveOrigin.current.y;
          const maxR = 44;
          const dist = Math.hypot(dx, dy);
          const clamped = dist > maxR ? maxR / dist : 1;
          const nx = (dx * clamped) / maxR;
          const ny = (dy * clamped) / maxR;
          setKnob({ x: dx * clamped, y: dy * clamped });
          onMove(nx, ny);
        }}
        onPointerUp={(e) => {
          if (moveOrigin.current?.id === e.pointerId) {
            moveOrigin.current = null;
            setKnob({ x: 0, y: 0 });
            onMove(0, 0);
          }
        }}
        onPointerCancel={() => {
          moveOrigin.current = null;
          setKnob({ x: 0, y: 0 });
          onMove(0, 0);
        }}
      >
        <div
          className="w-11 h-11 rounded-full bg-[#2c5363]/85 border border-[#6ca7bd]"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Half Touch Look Zone */}
      <div
        className="absolute top-16 right-0 bottom-28 left-1/2 pointer-events-auto touch-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          lookTouch.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!lookTouch.current || lookTouch.current.id !== e.pointerId) return;
          const dx = e.clientX - lookTouch.current.x;
          const dy = e.clientY - lookTouch.current.y;
          lookTouch.current.x = e.clientX;
          lookTouch.current.y = e.clientY;
          onLook(dx, dy);
        }}
        onPointerUp={(e) => {
          if (lookTouch.current?.id === e.pointerId) lookTouch.current = null;
        }}
        onPointerCancel={() => {
          lookTouch.current = null;
        }}
      />

      {/* Action Buttons Bottom Right */}
      <div className="absolute bottom-7 right-5 flex items-center gap-3 pointer-events-auto">
        <button
          type="button"
          onClick={() => {
            const next = !sprintOn;
            setSprintOn(next);
            onSprintChange(next);
          }}
          className={`h-12 px-4 text-xs font-mono-tech border cursor-pointer ${
            sprintOn
              ? 'bg-[#1a434a] border-[#52a6bd] text-[#eef8fa]'
              : 'bg-[#090e13]/85 border-[#2d4454] text-[#b8c7d2]'
          }`}
        >
          {locale === 'pt-BR' ? 'CORRER' : 'SPRINT'}
        </button>

        <button
          type="button"
          onClick={onInteract}
          disabled={!canInteract}
          className={`h-12 px-5 text-xs font-mono-tech border cursor-pointer ${
            canInteract
              ? 'bg-[#1d4c5c] border-[#66b8cc] text-[#f2fafc]'
              : 'bg-[#090e13]/65 border-[#22323d] text-[#6d8291]'
          }`}
        >
          {locale === 'pt-BR' ? 'INTERAGIR' : 'INTERACT'}
        </button>
      </div>
    </div>
  );
}
