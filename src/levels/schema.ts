import { z } from 'zod';
import { DETECTOR_MIN_X, DETECTOR_MAX_X } from '../engine/constants';

export const CloudProfileSchema = z.object({
  peakR: z.number().default(70),
  width: z.number().default(40),
  maxR: z.number().default(160),
  strength: z.number().default(1),
});

export const AtomSchema = z.object({
  x: z.number(),
  y: z.number(),
  Z: z.number(),
  cloud: z.union([z.boolean(), CloudProfileSchema]).optional(),
  label: z.string().optional(),
});

export const GoalSchema = z.object({
  landing: z.object({
    min: z.number().min(DETECTOR_MIN_X).max(DETECTOR_MAX_X),
    max: z.number().min(DETECTOR_MIN_X).max(DETECTOR_MAX_X),
  }).refine((window) => window.min <= window.max, 'landing.min must be <= landing.max'),
  loss: z
    .object({
      min: z.number(),
      max: z.number(),
    }).refine((window) => window.min <= window.max, 'loss.min must be <= loss.max')
    .optional(),
});

export const BeamOverrideSchema = z.object({
  minEnergy: z.number().default(20),
  maxEnergy: z.number().default(300),
  energyStep: z.number().default(5),
  defaultEnergy: z.number().default(100),
  minImpact: z.number().default(-150),
  maxImpact: z.number().default(150),
  impactStep: z.number().default(1),
  defaultImpact: z.number().default(-60),
});

export const BurstConfigSchema = z.object({
  jitterPm: z.number().default(8),
  shots: z.number().default(25),
  quota: z.object({
    hits: z.number(),
    of: z.number(),
  }),
  doseBudget: z.number().default(50),
});

export const LevelSchema = z.object({
  id: z.string(),
  world: z.number(),
  worldName: z.string().optional(),
  name: z.string(),
  brief: z.string(),
  goalText: z.string(),
  atoms: z.array(AtomSchema),
  goal: GoalSchema,
  par: z.number(),
  winNote: z.string(),
  beam: BeamOverrideSchema.optional(),
  burst: BurstConfigSchema.optional(),
});

export type LevelData = z.infer<typeof LevelSchema>;
export type AtomData = z.infer<typeof AtomSchema>;
export type GoalData = z.infer<typeof GoalSchema>;
export type CloudProfileData = z.infer<typeof CloudProfileSchema>;
