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
import w5_01 from './data/w5-01.json';
import w5_02 from './data/w5-02.json';
import w5_03 from './data/w5-03.json';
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
  w5_01,
  w5_02,
  w5_03,
];

// Validate all levels at build/load time against Zod schema
export const LEVELS: LevelData[] = rawCampaignLevels.map((raw, idx) => {
  const parsed = LevelSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `Invalid level data in index ${idx} (${raw.id}): ${parsed.error.message}`
    );
  }
  return parsed.data;
});

export const SANDBOX_DEFAULT_LEVEL: LevelData = LevelSchema.parse(sandboxRaw);

export function getLevelById(id: string): LevelData | undefined {
  return LEVELS.find((l) => l.id === id);
}

export function getLevelsByWorld(worldNumber: number): LevelData[] {
  return LEVELS.filter((l) => l.world === worldNumber);
}

export const WORLDS = [
  { id: 1, name: 'First Flight', desc: 'Learn to aim, then learn to float' },
  { id: 2, name: 'Proton Village', desc: 'Weave past groups of grumpy protons' },
  { id: 3, name: 'Mud Swamp', desc: 'Get there without getting stuck' },
  { id: 4, name: 'Mixed Neighborhood', desc: 'Some pull, some push, some hide' },
  { id: 5, name: 'Crystal Canyon', desc: 'Thread the gates between the rocks' },
] as const;
