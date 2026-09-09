import { LevelData, LevelSchema } from './schema';

import w1_01 from './data/w1-01.json';
import w1_02 from './data/w1-02.json';
import w1_03 from './data/w1-03.json';
import w2_01 from './data/w2-01.json';
import w2_02 from './data/w2-02.json';
import w2_03 from './data/w2-03.json';
import w3_01 from './data/w3-01.json';
import w3_02 from './data/w3-02.json';
import w3_03 from './data/w3-03.json';
import w4_01 from './data/w4-01.json';
import w4_02 from './data/w4-02.json';
import w4_03 from './data/w4-03.json';
import sandboxRaw from './data/sandbox.json';

const rawCampaignLevels = [
  w1_01,
  w1_02,
  w1_03,
  w2_01,
  w2_02,
  w2_03,
  w3_01,
  w3_02,
  w3_03,
  w4_01,
  w4_02,
  w4_03,
];

// Validate all levels at build/load time against Zod schema
export const LEVELS: LevelData[] = rawCampaignLevels.map((raw, idx) => {
  const parsed = LevelSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `Invalid level data in index ${idx} (${raw?.id || 'unknown'}): ${parsed.error.message}`
    );
  }
  return parsed.data;
});

export const SANDBOX_DEFAULT_LEVEL: LevelData = LevelSchema.parse(sandboxRaw);

export function getLevelById(id: string): LevelData | undefined {
  if (id === 'sandbox') return SANDBOX_DEFAULT_LEVEL;
  return LEVELS.find((l) => l.id === id);
}

export function getLevelsByWorld(worldNumber: number): LevelData[] {
  return LEVELS.filter((l) => l.world === worldNumber);
}

export const WORLDS = [
  { id: 1, name: '1. First Flight', desc: 'Control where the electron lands with drop position and power' },
  { id: 2, name: '2. Proton Village', desc: 'Steer your parachute past groups of grumpy protons' },
  { id: 3, name: '3. Mud Swamp', desc: 'Reach the landing bar while managing the mud toll' },
  { id: 4, name: '4. Mixed Neighborhood', desc: 'Find a safe route past little and big protons' },
] as const;
