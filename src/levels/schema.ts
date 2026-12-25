import { z } from 'zod';
import { DETECTOR_MIN_X, DETECTOR_MAX_X, WORLD_HEIGHT, WORLD_WIDTH } from '../engine/constants';

const x = z.number().min(0).max(WORLD_WIDTH);
const y = z.number().min(0).max(WORLD_HEIGHT);
const landingX = z.number().min(DETECTOR_MIN_X).max(DETECTOR_MAX_X);

/** Also validates bodies that arrive through a shared Playground link. */
export const AtomSchema = z.object({
  x,
  y,
  Z: z.number().min(-120).max(120), // Negative charges repel the electron
  cloud: z.union([
    z.boolean(),
    z.object({
      peakR: z.number().positive(),
      width: z.number().positive(),
      maxR: z.number().positive(),
      strength: z.number().nonnegative(),
    }).partial(),
  ]).optional(),
  hidden: z.boolean().optional(),
});

const range = (limits: z.ZodNumber) => z.object({ min: limits, max: limits })
  .refine((r) => r.min <= r.max, 'min must be <= max');

export const LevelSchema = z.object({
  id: z.string(),
  world: z.number(),
  worldName: z.string().optional(),
  name: z.string(),
  brief: z.string(),
  atoms: z.array(AtomSchema).min(1),
  walls: z.array(z.object({ x, y, w: z.number().positive(), h: z.number().positive() })).optional(),
  /** Pickups along the ideal flight: three per campaign level, none in the Playground. */
  stars: z.array(z.object({ x, y })).default([]),
  goal: z.object({ landing: range(landingX), loss: range(z.number()).optional() }),
  /** A control whose min equals its max is locked. */
  beam: z.object({
    minEnergy: z.number(),
    maxEnergy: z.number(),
    energyStep: z.number().positive(),
    defaultEnergy: z.number(),
    minImpact: z.number(),
    maxImpact: z.number(),
    defaultImpact: z.number(),
  }),
  par: z.number().positive(),
  winNote: z.string(),
});

/** A level carries its own atoms and walls, so it can be passed to simulateShot as the scene. */
export type LevelData = z.infer<typeof LevelSchema>;
export type BeamRange = LevelData['beam'];
