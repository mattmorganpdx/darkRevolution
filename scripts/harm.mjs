// How long every attack of the elf takes, and the harm a second of each weapon and of the swapper bot against straw dummies.
import { loadModule } from './lib/modules.mjs';

const { attackTimes, chainTimes, harmTable } = await loadModule('src/bots/balance.ts');
const round = (rows) => rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 100) / 100 : v])));

console.log('Seconds from the press; reach from the front of the elf');
console.table(round(attackTimes()));
console.log('A whole light chain, without holds');
console.table(round(chainTimes()));
console.log('Harm a second, with holds, lights only, against one dummy and three side by side');
console.table(round(harmTable()));
