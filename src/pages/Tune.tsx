import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ABSORB_EV, CENTER_X, DETECTOR_MAX_X, DETECTOR_MIN_X } from '../engine/constants';
import { evaluateGoal } from '../engine/goals';
import { simulateShot } from '../engine/integrate';
import { beamGrid } from '../engine/sweep';
import { Goal, Outcome } from '../engine/types';
import { useGame } from '../game/store';
import { getLevelById, getLevelsByWorld, WORLDS } from '../levels';

interface Cell { outcome: Outcome; landingX: number | null; lossEV: number }

const KINDS = {
  win: { color: '#35d07f', name: 'Clears the level' },
  pad: { color: '#ffc928', name: 'On the pad, wrong mud' },
  mud: { color: '#4aa8ff', name: 'Right mud, off the pad' },
  splat: { color: '#e0503f', name: 'Stuck in the mud' },
  rock: { color: '#8d7ce0', name: 'Hits rock' },
  miss: { color: '#2b2140', name: 'Misses' },
} as const;
type Kind = keyof typeof KINDS;

function classify({ outcome, landingX, lossEV }: Cell, goal: Goal): Kind {
  const { hit, targetMatch, lossMatch } = evaluateGoal(outcome, landingX, lossEV, goal);
  if (hit) return 'win';
  if (outcome === 'absorbed') return 'splat';
  if (outcome === 'blocked') return 'rock';
  if (targetMatch) return 'pad';
  return goal.loss && lossMatch ? 'mud' : 'miss';
}

interface WindowProps {
  title: string; unit: string; min: number; max: number; offset?: number;
  value: { min: number; max: number };
  onChange: (value: { min: number; max: number }) => void;
}

const WindowSliders: React.FC<WindowProps> = ({ title, unit, min, max, offset = 0, value, onChange }) => (
  <fieldset className="window">
    <legend>{title}: {value.min - offset} to {value.max - offset} {unit}</legend>
    <label className="dial">From <input type="range" min={min} max={max} value={value.min}
      onChange={(e) => onChange({ ...value, min: Math.min(Number(e.target.value), value.max) })} /></label>
    <label className="dial">To <input type="range" min={min} max={max} value={value.max}
      onChange={(e) => onChange({ ...value, max: Math.max(Number(e.target.value), value.min) })} /></label>
  </fieldset>
);

/** Fires every setting a level allows and maps what happens, so its goal can be tuned. */
export const Tune: React.FC = () => {
  const { state } = useGame();
  const [levelId, setLevelId] = useState(state.currentLevelId);
  const level = getLevelById(levelId)!;
  const [goal, setGoal] = useState<Goal>(level.goal);
  const [cells, setCells] = useState<Cell[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { energies, impacts } = useMemo(() => beamGrid(level), [level]);
  const total = energies.length * impacts.length;

  // Flights don't depend on the goal, so each level is swept once, a slice per frame to keep the page responsive.
  useEffect(() => {
    const done: Cell[] = [];
    let raf = 0;
    const work = () => {
      const until = performance.now() + 12;
      while (done.length < total && performance.now() < until) {
        const energyKeV = energies[Math.floor(done.length / impacts.length)];
        const impactPm = impacts[done.length % impacts.length];
        const { outcome, landingX, lossEV } = simulateShot(level, { energyKeV, impactPm }, undefined, { recordTrail: false });
        done.push({ outcome, landingX, lossEV });
      }
      setCells(done.slice());
      if (done.length < total) raf = requestAnimationFrame(work);
    };
    raf = requestAnimationFrame(work);
    return () => cancelAnimationFrame(raf);
  }, [level, energies, impacts, total]);

  const kinds = useMemo(() => cells.map((cell) => classify(cell, goal)), [cells, goal]);

  useEffect(() => {
    // One pixel per setting, scaled up by CSS.
    const canvas = canvasRef.current!;
    canvas.width = impacts.length;
    canvas.height = energies.length;
    const ctx = canvas.getContext('2d')!;
    kinds.forEach((kind, i) => {
      ctx.fillStyle = KINDS[kind].color;
      ctx.fillRect(i % impacts.length, energies.length - 1 - Math.floor(i / impacts.length), 1, 1);
    });
  }, [kinds, energies, impacts]);

  const count = (kind: Kind) => kinds.filter((k) => k === kind).length;
  const share = cells.length ? (100 * count('win')) / cells.length : 0;
  const { minEnergy, maxEnergy, minImpact, maxImpact } = level.beam;

  return (
    <div className="lab">
      <section className="panel">
        <header>
          <h1>Lab</h1>
          <label>Level{' '}
            <select value={levelId} onChange={(e) => { setLevelId(e.target.value); setGoal(getLevelById(e.target.value)!.goal); }}>
              {WORLDS.map((world) => (
                <optgroup key={world.id} label={world.name}>
                  {getLevelsByWorld(world.id).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        </header>
        <p>Every drop this level allows, all flown at once. Spoilers inside!</p>
        <div className="heatmap">
          <span className="axis-y">{maxEnergy} keV</span>
          <canvas ref={canvasRef} role="img" aria-label={`Outcome map: ${share.toFixed(1)}% of settings clear the level`} />
          <span className="axis-y end">{minEnergy} keV</span>
          <span className="axis-x">{minImpact} pm</span><span className="axis-x end">{maxImpact} pm</span>
        </div>
      </section>
      <section className="panel">
        <h2>{cells.length < total ? `Flying… ${Math.floor((100 * cells.length) / total)}%` : `${share.toFixed(1)}% of drops clear it`}</h2>
        <ul className="legend">
          {(Object.keys(KINDS) as Kind[]).filter((kind) => kind === 'win' || count(kind) > 0).map((kind) => (
            <li key={kind}><i style={{ background: KINDS[kind].color }} /> {KINDS[kind].name} <b>{count(kind)}</b></li>
          ))}
        </ul>
        <h2>Try another goal</h2>
        <WindowSliders title="Landing pad" unit="pm" min={DETECTOR_MIN_X} max={DETECTOR_MAX_X} offset={CENTER_X}
          value={goal.landing} onChange={(landing) => setGoal({ ...goal, landing })} />
        {goal.loss
          ? <WindowSliders title="Mud" unit="eV" min={0} max={ABSORB_EV} value={goal.loss} onChange={(loss) => setGoal({ ...goal, loss })} />
          : <button className="btn" onClick={() => setGoal({ ...goal, loss: { min: 10, max: 30 } })}>Add a mud window</button>}
        <button className="btn" onClick={() => setGoal(level.goal)} disabled={goal === level.goal}>Back to the real goal</button>
      </section>
    </div>
  );
};
