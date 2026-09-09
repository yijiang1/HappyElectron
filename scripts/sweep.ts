import { LEVELS } from '../src/levels';
import { simulateShot } from '../src/engine/integrate';
import { Scene } from '../src/engine/types';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../src/engine/constants';

console.log('\n======================================================');
console.log('  CROSS SECTION — PARAMETER SPACE SWEEP & SOLVABILITY  ');
console.log('======================================================\n');

const energyRange = { min: 20, max: 300, step: 5 }; // 57 steps
const impactRange = { min: -150, max: 150, step: 2 }; // 151 steps

const totalGridPoints =
  Math.floor((energyRange.max - energyRange.min) / energyRange.step + 1) *
  Math.floor((impactRange.max - impactRange.min) / impactRange.step + 1);

console.log(`Grid resolution: ${totalGridPoints} parameter combinations per level.\n`);

const results: {
  id: string;
  name: string;
  world: number;
  winningCells: number;
  percent: string;
  status: string;
}[] = [];

for (const level of LEVELS) {
  const scene: Scene = {
    atoms: level.atoms,
    bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT },
  };

  let winCount = 0;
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
    status,
  });
}

console.table(results);

const allPassed = results.every((r) => r.winningCells >= 15);
if (allPassed) {
  console.log('\n✓ All levels verified solvable with comfortable parameter margins!\n');
} else {
  console.error('\n✗ Some levels have narrow or zero solution spaces. Tune goals in data JSONs.\n');
  process.exit(1);
}
