import React, { useState } from 'react';
import { Link2, Plus, Trash2 } from 'lucide-react';
import { CENTER_X, WORLD_HEIGHT, WORLD_WIDTH } from '../engine/constants';
import { Atom, BeamParams, ShotResult } from '../engine/types';
import { useGame } from '../game/store';
import { getLevelById, SANDBOX_DEFAULT_LEVEL } from '../levels';
import { AtomSchema } from '../levels/schema';
import { Stage } from '../render/Stage';
import { useFlight } from '../render/useFlight';
import { ControlDeck } from '../ui/ControlDeck';

const { beam } = SANDBOX_DEFAULT_LEVEL;
const MAX_BODIES = 24;
/** How close to the arena's edges a body may sit, in pm. */
const EDGE_X = 30;
const EDGE_Y = 90;
const PRESETS = [
  { name: 'Sleepy atom', Z: 6 },
  { name: 'Small proton', Z: 29 },
  { name: 'Big proton', Z: 79 },
  { name: 'Mega proton', Z: 110 },
  { name: 'Bouncer', Z: -50 },
  { name: 'Mega bouncer', Z: -100 },
];
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const signed = (value: number) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));
const kind = ({ Z }: Atom) => (Z < 0 ? 'Bouncer' : Z < 25 ? 'Sleepy atom' : 'Proton');

/** Shared links are untrusted input, so anything malformed falls back to the default scene. */
function loadShared(): Atom[] {
  const { hash } = window.location;
  if (!hash.startsWith('#sandbox=')) return SANDBOX_DEFAULT_LEVEL.atoms;
  try {
    return AtomSchema.array().max(MAX_BODIES).parse(JSON.parse(decodeURIComponent(hash.slice('#sandbox='.length))));
  } catch {
    return SANDBOX_DEFAULT_LEVEL.atoms;
  }
}

function report({ outcome, landingX, lossEV }: ShotResult): string {
  const toll = `${Math.round(lossEV * 10) / 10} eV of mud`;
  if (outcome === 'absorbed') return 'Splat! 60 eV of mud is the limit.';
  if (outcome === 'trapped') return 'Round and round it went, and never came down.';
  if (landingX === null) return `Flew out of the arena with ${toll}.`;
  const offset = Math.round(landingX - CENTER_X);
  return `Landed ${Math.abs(offset)} pm ${offset < 0 ? 'left' : 'right'} of centre with ${toll}.`;
}

export const Sandbox: React.FC = () => {
  const { state } = useGame();
  const { settings } = state;
  const { flight, launch, skip, clear } = useFlight(settings);
  const [atoms, setAtoms] = useState(loadShared);
  const [selected, setSelected] = useState<number | null>(null);
  const [energy, setEnergy] = useState(beam.defaultEnergy);
  const [impact, setImpact] = useState(beam.defaultImpact);
  const [flying, setFlying] = useState(false);
  const [shots, setShots] = useState<(BeamParams & { result: ShotResult })[]>([]);
  const [shared, setShared] = useState('');

  const body = selected === null ? undefined : atoms[selected];

  /** Any change to the scene makes the last flight and the copied link out of date. */
  const change = (next: Atom[]) => {
    if (flying) return;
    clear();
    setAtoms(next);
    setShared('');
  };
  const edit = (index: number, patch: Partial<Atom>) =>
    change(atoms.map((atom, i) => (i === index ? { ...atom, ...patch } : atom)));
  const move = (index: number, x: number, y: number) =>
    edit(index, { x: clamp(x, EDGE_X, WORLD_WIDTH - EDGE_X), y: clamp(y, EDGE_Y, WORLD_HEIGHT - EDGE_Y) });

  const add = (Z: number) => {
    // Step along so new bodies never land exactly on top of each other.
    const n = atoms.length;
    change([...atoms, { x: 260 + ((n * 137) % 440), y: 180 + ((n * 83) % 200), Z }]);
    setSelected(n);
  };

  const fire = () => {
    if (flying) return skip();
    const settingsNow = { energyKeV: energy, impactPm: impact };
    setFlying(true);
    launch({ atoms }, settingsNow, undefined, [], {
      onLand: ({ result }) => {
        setFlying(false);
        setShots((past) => [...past.slice(-3), { ...settingsNow, result }]);
      },
    });
  };

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#sandbox=${encodeURIComponent(JSON.stringify(atoms))}`;
    try {
      await navigator.clipboard.writeText(url);
      setShared('Link copied!');
    } catch {
      window.prompt('Copy this link to share your playground:', url);
    }
  };

  const dial = (name: string, value: number, min: number, max: number, shown: string, onChange: (value: number) => void) => (
    <label className="dial">{name}
      <input type="range" min={min} max={max} value={value} aria-valuetext={shown} onChange={(e) => onChange(Number(e.target.value))} />
      <b aria-hidden="true">{shown}</b>
    </label>
  );

  const last = shots[shots.length - 1];
  return (
    <div className="sandbox">
      <Stage busy={flying} onImpact={(value) => setImpact(clamp(value, beam.minImpact, beam.maxImpact))}
        label={`Playground with ${atoms.length} ${atoms.length === 1 ? 'body' : 'bodies'}`}
        onPick={setSelected} onMove={(index, { x, y }) => move(index, x, y)}
        world={getLevelById(state.currentLevelId)!.world} atoms={atoms} selected={selected}
        impact={impact} slot={{ min: beam.minImpact, max: beam.maxImpact }}
        ghosts={shots.map((shot) => shot.result.trail)} flight={flight}
        showGuide={settings.showAimGuide} calm={settings.reducedMotion} />

      <ControlDeck beam={beam} energy={energy} impact={impact} flying={flying} onFire={fire} tried={shots} tone="brief"
        message={last ? report(last.result) : 'Your arena. Drag anything, add anything, then drop.'}
        onEnergy={(value) => setEnergy(clamp(value, beam.minEnergy, beam.maxEnergy))}
        onImpact={(value) => setImpact(clamp(value, beam.minImpact, beam.maxImpact))} />

      <section className="workshop" aria-label="Workshop">
        <header>
          <h2>Workshop</h2>
          <button className="btn" onClick={share}><Link2 size={18} /> <span role="status">{shared || 'Share'}</span></button>
        </header>
        <div className="presets">
          {PRESETS.map(({ name, Z }) => (
            <button key={name} className="btn" data-kind={Z < 0 ? 'push' : Z < 25 ? 'sleepy' : 'pull'}
              onClick={() => add(Z)} disabled={flying || atoms.length >= MAX_BODIES}><Plus size={16} /> {name}</button>
          ))}
        </div>
        <div className="bodies" role="group" aria-label="Pick a body to edit">
          {atoms.map((atom, i) => (
            <button key={i} aria-pressed={selected === i} data-kind={atom.Z < 0 ? 'push' : atom.Z < 25 ? 'sleepy' : 'pull'}
              aria-label={`${kind(atom)} ${i + 1}, charge ${atom.Z}`} onClick={() => setSelected(selected === i ? null : i)}>
              {signed(atom.Z)}
            </button>
          ))}
        </div>
        {body ? (
          <fieldset className="editor" aria-disabled={flying}>
            <legend>{kind(body)} {selected! + 1}{body.Z ? (body.Z < 0 ? ', pushes' : ', pulls') : ''}</legend>
            {dial('Charge', body.Z, -120, 120, signed(body.Z), (Z) => edit(selected!, { Z }))}
            {dial('Across', body.x, EDGE_X, WORLD_WIDTH - EDGE_X, `${signed(body.x - CENTER_X)} pm`, (x) => move(selected!, x, body.y))}
            {dial('Down', body.y, EDGE_Y, WORLD_HEIGHT - EDGE_Y, `${body.y} pm`, (y) => move(selected!, body.x, y))}
            <div className="editor-row">
              <label className="check"><input type="checkbox" checked={!!body.cloud} onChange={(e) => edit(selected!, { cloud: e.target.checked })} /> Muddy</label>
              <button className="btn" onClick={() => { if (!flying) { change(atoms.filter((_, i) => i !== selected)); setSelected(null); } }}><Trash2 size={18} /> Remove</button>
            </div>
          </fieldset>
        ) : <p>Pick a body to change its charge, spot or mud.</p>}
      </section>
    </div>
  );
};
