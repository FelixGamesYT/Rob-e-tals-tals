import { useState } from 'react';
import { STRINGS } from '../game/localization';
import { applyQualityPreset } from '../game/rules';
import type { GameSettings, QualityProfile, TouchMode } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onToggleFullscreen: () => void;
  onClose: () => void;
}

type SettingsTab = 'audio' | 'graphics' | 'controls' | 'accessibility';

export function SettingsModal({
  settings,
  onChange,
  onToggleFullscreen,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('audio');
  const s = STRINGS[settings.locale];

  const update = (patch: Partial<GameSettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070a]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={s.settings}
    >
      <div className="w-full max-w-xl bg-[#0c1218] border border-[#2b3d4a] p-6 text-[#d6e0e8]">
        <div className="flex items-center justify-between border-b border-[#1d2b35] pb-3 mb-4">
          <h2 className="font-display text-xl font-semibold tracking-wide text-[#eaf2f6]">
            {s.settings}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs bg-[#152029] hover:bg-[#1d2c38] border border-[#2f4453] cursor-pointer"
          >
            {s.close}
          </button>
        </div>

        {/* Interactive Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-5" role="tablist">
          {(['audio', 'graphics', 'controls', 'accessibility'] as SettingsTab[]).map((t) => {
            const label =
              t === 'audio'
                ? s.tabAudio
                : t === 'graphics'
                  ? s.tabGraphics
                  : t === 'controls'
                    ? s.tabControls
                    : s.tabAccessibility;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  tab === t
                    ? 'bg-[#1b3c4a] text-[#f0f7fa] border border-[#447c92]'
                    : 'bg-[#101820] text-[#8ca0ae] border border-[#202f3a] hover:text-[#d6e0e8]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="space-y-4 min-h-[250px] text-sm">
          {tab === 'audio' && (
            <>
              <SliderRow
                label={s.masterVol}
                value={settings.masterVolume}
                onChange={(v) => update({ masterVolume: v })}
              />
              <SliderRow
                label={s.musicVol}
                value={settings.musicVolume}
                onChange={(v) => update({ musicVolume: v })}
              />
              <SliderRow
                label={s.sfxVol}
                value={settings.sfxVolume}
                onChange={(v) => update({ sfxVolume: v })}
              />
              <SliderRow
                label={s.voiceVol}
                value={settings.voiceVolume}
                onChange={(v) => update({ voiceVolume: v })}
              />
            </>
          )}

          {tab === 'graphics' && (
            <>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="quality-select" className="text-[#b8c7d2]">
                  {s.qualityProfile}
                </label>
                <select
                  id="quality-select"
                  value={settings.quality}
                  onChange={(e) =>
                    onChange(applyQualityPreset(settings, e.target.value as QualityProfile))
                  }
                  className="bg-[#111a22] border border-[#2a3b47] px-3 py-1.5 text-sm text-[#e3ecf2]"
                >
                  <option value="low">{s.qualityLow}</option>
                  <option value="medium">{s.qualityMedium}</option>
                  <option value="high">{s.qualityHigh}</option>
                </select>
              </div>
              <SliderRow
                label={s.renderScale}
                min={0.5}
                max={1.0}
                step={0.05}
                value={settings.renderScale}
                onChange={(v) => update({ renderScale: v })}
              />
              <ToggleRow
                label={s.shadows}
                checked={settings.shadows}
                onChange={(v) => update({ shadows: v })}
              />
              <ToggleRow
                label={s.effects}
                checked={settings.effects}
                onChange={(v) => update({ effects: v })}
              />
              <div className="flex items-center justify-between gap-4 pt-1">
                <span className="text-[#b8c7d2]">{s.fullscreenMode}</span>
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="px-3.5 py-1.5 text-xs bg-[#162733] hover:bg-[#1f3646] border border-[#355c70] text-[#e6f1f6] cursor-pointer"
                >
                  {settings.fullscreen ? s.fullscreenOn : s.fullscreenOff}
                </button>
              </div>
            </>
          )}

          {tab === 'controls' && (
            <>
              <SliderRow
                label={s.sensitivity}
                min={0.05}
                max={0.8}
                step={0.02}
                value={settings.sensitivity}
                onChange={(v) => update({ sensitivity: v })}
              />
              <ToggleRow
                label={s.invertY}
                checked={settings.invertY}
                onChange={(v) => update({ invertY: v })}
              />
              <ToggleRow
                label={s.toggleSprint}
                checked={settings.toggleSprint}
                onChange={(v) => update({ toggleSprint: v })}
              />
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="touch-select" className="text-[#b8c7d2]">
                  {s.touchControls}
                </label>
                <select
                  id="touch-select"
                  value={settings.touchMode}
                  onChange={(e) => update({ touchMode: e.target.value as TouchMode })}
                  className="bg-[#111a22] border border-[#2a3b47] px-3 py-1.5 text-sm text-[#e3ecf2]"
                >
                  <option value="auto">{s.touchAuto}</option>
                  <option value="on">{s.touchOn}</option>
                  <option value="off">{s.touchOff}</option>
                </select>
              </div>
            </>
          )}

          {tab === 'accessibility' && (
            <>
              <ToggleRow
                label={s.reduceMotion}
                checked={settings.reduceMotion}
                onChange={(v) => update({ reduceMotion: v })}
              />
              <ToggleRow
                label={s.subtitles}
                checked={settings.subtitles}
                onChange={(v) => update({ subtitles: v })}
              />
              <ToggleRow
                label={s.reduceFlashing}
                checked={settings.reduceFlashing}
                onChange={(v) => update({ reduceFlashing: v })}
              />
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="lang-select" className="text-[#b8c7d2]">
                  {s.language}
                </label>
                <select
                  id="lang-select"
                  value={settings.locale}
                  onChange={(e) =>
                    update({ locale: e.target.value as 'pt-BR' | 'en' })
                  }
                  className="bg-[#111a22] border border-[#2a3b47] px-3 py-1.5 text-sm text-[#e3ecf2]"
                >
                  <option value="pt-BR">Português (BR)</option>
                  <option value="en">English</option>
                </select>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.05,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[#b8c7d2]">{label}</span>
      <div className="flex items-center gap-3 w-52">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          aria-label={label}
          className="w-full accent-[#4f92ab]"
        />
        <span className="font-mono-tech text-xs text-[#89a5b5] w-10 text-right">
          {Math.round(value * 100)}%
        </span>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 cursor-pointer">
      <span className="text-[#b8c7d2]">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[#4f92ab]"
      />
    </label>
  );
}
