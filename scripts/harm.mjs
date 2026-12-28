// How long every attack of the elf takes, and the harm a second of each way of fighting against straw dummies.
import { loadModule } from './lib/modules.mjs';

const { attackTimes, flowTimes, handTable, harmTable } = await loadModule('src/bots/balance.ts');
const round = (rows) => rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 100) / 100 : v])));

console.log('Seconds from the press. `returns` is when a Hit may follow, if it struck; reach from the front of the elf');
console.table(round(attackTimes()));
console.log('From the first press to the next, without holds');
console.table(round(flowTimes()));
console.log('Harm a second, with holds, against one dummy and three side by side: the first pair');
console.table(round(harmTable()));
console.log('Every weapon in each hand, and every pair');
console.table(round(handTable()));
