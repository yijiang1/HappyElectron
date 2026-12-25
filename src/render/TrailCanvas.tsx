import React, { RefObject, useEffect, useRef } from 'react';
import { CENTER_X, FLOOR_Y, GUN_Y, WORLD_HEIGHT, WORLD_WIDTH } from '../engine/constants';
import { Atom, Goal, Point, Wall } from '../engine/types';
import { drawAmbient } from './draw/backdrop';
import { bodyRadius, drawBody, drawCrate, drawField, drawMud, drawStar } from './draw/bodies';
import { burst, Particles, stepParticles } from './draw/effects';
import { drawLossHalo } from './draw/energy';
import { Ctx, fitCanvas, ink } from './draw/kit';
import { drawElectron, Mood } from './draw/parachute';
import { drawPadBeacon } from './draw/scene';
import { drawFlightTrail, drawGhosts, drawGuide, drawRig } from './draw/trail';
import { BOING_DISTANCE, Flight } from './useFlight';

export interface TrailCanvasProps {
  world: number;
  atoms: Atom[];
  walls?: Wall[];
  stars?: Point[];
  goal?: Goal;
  impact: number;
  slot: { min: number; max: number };
  ghosts: Float32Array[];
  flight: RefObject<Flight | null>;
  /** Crates the player has already cracked open. */
  revealed?: ReadonlySet<number>;
  selected?: number | null;
  showGuide: boolean;
  /** Emphasises the drag handles until the player has found them. */
  coachDrag?: boolean;
  /** Reduced motion: the picture holds still. */
  calm: boolean;
}

/** Animation that outlives a frame. None of it affects the simulation. */
interface Motion { flight: Flight | null; count: number; swing: number; spin: number; open: number; loaded: number; revealed?: ReadonlySet<number>; particles: Particles }

const FEET = 11; // The electron stands on the floor instead of sinking to its centre

function moodOf({ landed, result }: Flight): Mood {
  if (!landed) return 'whee';
  if (result.outcome === 'absorbed') return 'splat';
  if (result.outcome === 'blocked') return 'dizzy';
  return result.marker?.hit ? 'happy' : 'sad';
}

/** Fires one-off effects for whatever happened since the previous frame. */
function react(view: TrailCanvasProps, motion: Motion, at: Point): void {
  const flight = view.flight.current;
  const { particles } = motion;
  if (flight !== motion.flight) {
    Object.assign(motion, { flight, count: 0, swing: 0, spin: 0, open: 0, loaded: 0 });
    if (flight) burst(particles, 'pop', at.x, at.y - 26);
  }
  if (flight) {
    const crossed = (index: number) => index >= motion.count && index < flight.count;
    flight.pickups.forEach((index, i) => {
      const star = view.stars?.[i];
      if (star && index >= 0 && crossed(index)) burst(particles, 'star', star.x, star.y);
    });
    flight.passes.forEach((pass, i) => {
      if (view.atoms[i]?.Z < 0 && pass.distance < BOING_DISTANCE && crossed(pass.at)) burst(particles, 'boing', at.x, at.y);
    });
    if (flight.landed && motion.count < Infinity) {
      const { outcome, marker, landingX } = flight.result;
      if (outcome === 'absorbed') burst(particles, 'splat', at.x, at.y);
      else if (outcome === 'blocked') burst(particles, 'rock', at.x, at.y);
      else if (marker?.hit && view.goal) burst(particles, 'win', at.x, at.y);
      else if (landingX !== null) burst(particles, 'dust', at.x, at.y + 6);
      motion.count = Infinity;
    } else if (!flight.landed) {
      motion.count = flight.count;
    }
  }
  if (view.revealed !== motion.revealed) {
    view.revealed?.forEach((i) => { if (!motion.revealed?.has(i)) burst(particles, 'crate', view.atoms[i].x, view.atoms[i].y); });
    motion.revealed = view.revealed;
  }
}

function drawFrame(ctx: Ctx, view: TrailCanvasProps, motion: Motion, now: number, dt: number): void {
  const { world, atoms, walls = [], stars = [], goal, slot, calm } = view;
  const t = calm ? 0 : now;
  const flight = view.flight.current;
  const flying = !!flight && !flight.landed;
  const rig = { x: CENTER_X + view.impact, y: GUN_Y };

  // Position and heading of the electron in the air, if there is one
  let pilot: Point | null = null;
  let heading = { x: 0, y: 1 };
  if (flight) {
    const { trail } = flight.result;
    const i = Math.max(0, flight.count - 1);
    const back = Math.max(0, i - 6);
    const d = { x: trail[i * 2] - trail[back * 2], y: trail[i * 2 + 1] - trail[back * 2 + 1] };
    const length = Math.hypot(d.x, d.y);
    if (length > 0) heading = { x: d.x / length, y: d.y / length };
    pilot = {
      x: Math.max(18, Math.min(WORLD_WIDTH - 18, trail[i * 2])),
      y: Math.max(18, Math.min(trail[i * 2] > 24 && trail[i * 2] < WORLD_WIDTH - 24 ? FLOOR_Y - FEET : WORLD_HEIGHT - 18, trail[i * 2 + 1])),
    };
  }

  react(view, motion, pilot ?? rig);
  if (calm) {
    motion.particles.length = 0;
    motion.swing = flying ? Math.atan2(-heading.x, heading.y) : 0;
    motion.open = flying ? 1 : 0;
    motion.loaded = 1;
  } else {
    // The canopy trails the velocity on a damped spring, then flops over on landing.
    const target = flying ? Math.atan2(-heading.x, heading.y) : 1.9;
    const gap = Math.atan2(Math.sin(target - motion.swing), Math.cos(target - motion.swing));
    motion.spin += (gap * 130 - motion.spin * 13) * dt;
    motion.swing += motion.spin * dt;
    motion.open += ((flying ? 1 : 0.42) - motion.open) * Math.min(1, dt * 9);
    if (!flying) motion.loaded = Math.min(1, motion.loaded + dt * 3.4);
  }

  ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  drawAmbient(ctx, world, t);
  if (goal && !flight?.landed) drawPadBeacon(ctx, goal, calm ? 0.7 : t);

  const hidden = (i: number) => !!atoms[i].hidden && !view.revealed?.has(i);
  for (const atom of atoms) drawMud(ctx, atom, t);
  atoms.forEach((atom, i) => { if (!hidden(i)) drawField(ctx, atom, calm ? 1.4 : t); });
  drawGhosts(ctx, flight?.landed ? view.ghosts.slice(0, -1) : view.ghosts);
  if (view.showGuide && !flying) drawGuide(ctx, rig.x, walls, t);
  if (flight) {
    drawFlightTrail(ctx, flight.result.trail, flight.result.losses, flight.count, goal?.loss, flying);
  }
  stars.forEach((star, i) => {
    const at = flight?.pickups[i] ?? -1;
    drawStar(ctx, star, t, i, at >= 0 && at < flight!.count);
  });

  const watched = flying ? pilot : rig;
  const mood = !flight?.landed || !goal ? 'idle' : flight.result.marker?.hit ? 'beaten' : 'smug';
  atoms.forEach((atom, i) => {
    const gap = pilot && flying ? Math.hypot(pilot.x - atom.x, pilot.y - atom.y) - bodyRadius(atom.Z) : Infinity;
    const near = calm ? 0 : Math.max(0, Math.min(1, 1 - (gap - 8) / 80));
    if (view.selected === i) {
      ctx.save();
      ctx.setLineDash([9, 8]);
      ctx.lineDashOffset = -t * 22;
      ctx.beginPath();
      ctx.arc(atom.x, atom.y, bodyRadius(atom.Z) + 13, 0, Math.PI * 2);
      ink(ctx, 6);
      ink(ctx, 3, '#ffffff');
      ctx.restore();
    }
    if (hidden(i)) drawCrate(ctx, atom, near, t);
    else drawBody(ctx, atom, { t, seed: i, look: watched, near, mood });
  });

  // The next electron climbs aboard once the last one is down.
  const loaded = !flying && !(flight?.landed && goal && flight.result.marker?.hit);
  drawRig(ctx, { x: rig.x, min: CENTER_X + slot.min, max: CENTER_X + slot.max, t, loaded, nudge: view.coachDrag ? 1 : 0.55 });
  if (loaded) {
    const k = flight ? motion.loaded : 1;
    const pop = k < 1 ? 1 + 0.25 * Math.sin(k * Math.PI) : 1;
    ctx.save();
    ctx.translate(rig.x, rig.y);
    ctx.scale(k * pop, k * pop);
    drawElectron(ctx, 0, 0, { t, mood: 'calm', swing: 0, open: 0, look: { x: 0, y: 0.8 } });
    ctx.restore();
  }
  if (flight && pilot) {
    drawElectron(ctx, pilot.x, pilot.y, { t, mood: moodOf(flight), swing: motion.swing, open: motion.open, look: heading });
    if (goal?.loss) {
      const losses = flight.result.losses;
      drawLossHalo(ctx, pilot.x, pilot.y, flight.landed ? flight.result.lossEV : losses[Math.max(0, flight.count - 1)], goal.loss, flight.landed);
    }
  }
  stepParticles(ctx, motion.particles, dt);
}

/** Everything that moves, redrawn each frame straight from refs so flights never wait on React. */
export const TrailCanvas: React.FC<TrailCanvasProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const motion: Motion = { flight: null, count: 0, swing: 0, spin: 0, open: 0, loaded: 1, revealed: latest.current.revealed, particles: [] };
    let previous = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - previous) / 1000);
      previous = now;
      drawFrame(fitCanvas(canvas), latest.current, motion, now / 1000, dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" />;
};
