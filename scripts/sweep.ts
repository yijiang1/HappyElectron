import { LEVELS } from '../src/levels';
import { beamGrid, rateSetting } from '../src/engine/sweep';

// Fires every setting a player can select. Pass level ids to check just those: npm run sweep -- w3-01 w5-03
const ids = process.argv.slice(2);

const results = LEVELS.filter((level) => !ids.length || ids.includes(level.id)).map((level) => {
  const { energies, impacts } = beamGrid(level);
  const stars = energies.flatMap((e) => impacts.map((b) => rateSetting(level, e, b)));
  const percent = (count: number) => Math.round((1000 * count) / stars.length) / 10;
  const clears = percent(stars.filter((s) => s >= 0).length);
  const perfect = percent(stars.filter((s) => s === 3).length);
  const status = clears < 3 || perfect < 1 ? '✗ TOO HARD' : clears > 26 ? '✗ TOO EASY' : '✓ PASS';
  return { id: level.id, name: level.name, settings: stars.length, 'clears %': clears, '3 stars %': perfect, par: level.par, status };
});

console.table(results);

if (results.some((r) => r.status !== '✓ PASS')) {
  console.error('\n✗ Some levels are out of range. Tune them in src/levels/data.\n');
  process.exit(1);
}
console.log('\n✓ Every level can be cleared, can be perfected, and still takes some aiming.\n');
