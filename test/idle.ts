import { lazy } from './auto.ts';
let won = 0, hour = 0; const N = 24;
for (let k = 0; k < N; k++) { const s = lazy(0, ['bebok', 'utopiec'], 2, 300 + k * 11, false); if (s.status === 'won') { won++; hour += s.clock; } }
console.log(`pierwsza noc bez przenoszenia demonów: ${won}/${N}, śr. godzina ${won ? (hour / won).toFixed(1) : '-'}`);
