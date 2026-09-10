import { LEVELS } from '../src/levels';
import { simulateShot } from '../src/engine/integrate';
import { Scene } from '../src/engine/types';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../src/engine/constants';

console.log('\n======================================================');
console.log('  CROSS SECTION — PARAMETER SPACE SWEEP & SOLVABILITY  ');
console.log('======================================================\n');

console.log('Each level is swept only within its player-accessible beam controls.\n');

const results: {
  id: string;
  name: string;
  world: number;
  winningCells: number;
  percent: string;
  winRate: number;
  status: string;
}[] = [];

for (const level of LEVELS) {
  const scene: Scene = {
    atoms: level.atoms,
    bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT },
  };

  let winCount = 0;
  const energyRange = {
    min: level.beam?.minEnergy ?? 20,
    max: level.beam?.maxEnergy ?? 300,
    step: level.beam?.energyStep ?? 5,
  };
  const impactRange = {
    min: level.beam?.minImpact ?? -150,
    max: level.beam?.maxImpact ?? 150,
    step: Math.max(1, level.beam?.impactStep ?? 1),
  };
  const totalGridPoints =
    Math.floor((energyRange.max - energyRange.min) / energyRange.step + 1) *
    Math.floor((impactRange.max - impactRange.min) / impactRange.step + 1);
  for (let e = energyRange.min; e <= energyRange.max; e += energyRange.step) {
    for (let b = impactRange.min; b <= impactRange.max; b += impactRange.step) {
      const res = simulateShot(
        scene,
        { energyKeV: e, impactPm: b },
        level.goal,
        { recordTrail: false }
      );
      if (res.marker?.hit) {
        winCount++;
      }
    }
  }

  const pct = ((winCount / totalGridPoints) * 100).toFixed(2);
  const status = winCount >= 40 ? '✓ PASS' : winCount >= 15 ? '~ NARROW' : '✗ FAIL';

  results.push({
    id: level.id,
    name: level.name,
    world: level.world,
    winningCells: winCount,
    percent: `${pct}%`,
    winRate: winCount / totalGridPoints,
    status,
  });
}

console.table(results.map(({ winRate, ...result }) => result));

const allPassed = results.every((r) => r.winningCells >= 40);
const increasingDifficulty = results.every((r, i) => i === 0 || r.winRate < results[i - 1].winRate * 0.9);
if (allPassed && increasingDifficulty) {
  console.log('\n✓ All levels are solvable and winning fractions decrease throughout the campaign!\n');
} else {
  console.error('\n✗ Some levels have narrow solution spaces or a difficulty reversal. Tune goals in data JSONs.\n');
  process.exit(1);
}
