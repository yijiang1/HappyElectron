import React, { useId } from 'react';
import { ChevronLeft, ChevronRight, Lock, Minus, Plus } from 'lucide-react';
import { sound } from '../audio/sound';
import { BeamRange } from '../levels/schema';

interface KnobProps {
  className: string;
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  /** Values tried on recent shots, oldest first, marked along the track. */
  tried: number[];
  ends: [string, string];
  nudge: [React.ReactNode, React.ReactNode];
  nudgeNames: [string, string];
  /** Ignores input during a flight. Uses aria-disabled, so keyboard focus stays put. */
  busy: boolean;
  onChange: (value: number) => void;
}

const Knob: React.FC<KnobProps> = ({ className, label, value, unit, min, max, step, tried, ends, nudge, nudgeNames, busy, onChange }) => {
  const id = useId();
  const locked = min === max;
  const fraction = (v: number) => (locked ? 0 : (Math.max(min, Math.min(max, v)) - min) / (max - min));
  const nudgeButton = (side: 0 | 1) => {
    const off = busy || (side ? value >= max : value <= min);
    return (
      <button className="btn icon" aria-label={nudgeNames[side]} aria-disabled={off}
        onClick={() => { if (!off) { sound.playClick(); onChange(value + (side ? step : -step)); } }}>{nudge[side]}</button>
    );
  };

  return (
    <div className={`knob ${className}`}>
      <div className="knob-head">
        <label htmlFor={id}>{label}</label>
        {locked && <span className="knob-lock"><Lock size={13} aria-hidden="true" /> Locked</span>}
        <output htmlFor={id}>{String(value).replace('-', '−')}<small> {unit}</small></output>
      </div>
      <div className="knob-row">
        {nudgeButton(0)}
        <div className="knob-track" style={{ '--at': fraction(value) } as React.CSSProperties}>
          <input id={id} type="range" min={min} max={max} step={step} value={value} disabled={locked} aria-disabled={busy}
            aria-valuetext={`${value} ${unit}`} onChange={(e) => { if (!busy) onChange(Number(e.target.value)); }} />
          {!locked && tried.map((v, i) => (
            <i key={i} className="knob-tried" style={{ '--at': fraction(v), opacity: (i + 1) / tried.length } as React.CSSProperties} />
          ))}
        </div>
        {nudgeButton(1)}
      </div>
      <div className="knob-ends" aria-hidden="true"><span>{ends[0]}</span><span>{ends[1]}</span></div>
    </div>
  );
};

export interface BeamControlsProps {
  beam: BeamRange;
  energy: number;
  impact: number;
  tried: { energyKeV: number; impactPm: number }[];
  busy: boolean;
  onEnergy: (energy: number) => void;
  onImpact: (impact: number) => void;
}

/** The game's two inputs: where to let go, and how hard to push. */
export const BeamControls: React.FC<BeamControlsProps> = ({ beam, energy, impact, tried, busy, onEnergy, onImpact }) => (
  <>
    <Knob className="knob-aim" label="Drop spot" value={impact} unit="pm"
      min={beam.minImpact} max={beam.maxImpact} step={1} tried={tried.map((s) => s.impactPm)}
      ends={['left', 'right']} nudgeNames={['Nudge left', 'Nudge right']}
      nudge={[<ChevronLeft key="l" size={22} />, <ChevronRight key="r" size={22} />]}
      busy={busy} onChange={onImpact} />
    <Knob className="knob-power" label="Power" value={energy} unit="keV"
      min={beam.minEnergy} max={beam.maxEnergy} step={beam.energyStep} tried={tried.map((s) => s.energyKeV)}
      ends={['floaty', 'zippy']} nudgeNames={['Less power', 'More power']}
      nudge={[<Minus key="l" size={20} />, <Plus key="r" size={20} />]}
      busy={busy} onChange={onEnergy} />
  </>
);
