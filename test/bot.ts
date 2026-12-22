import { Sim, type Anchor, type TeamMember } from '../src/sim/sim.ts';
import { DEMONS } from '../src/data/demons.ts';
import type { DemonId, LevelDef } from '../src/data/types.ts';

/** Prosty gracz: ustawia demony przy ludziach i rzuca moc o najlepszym stosunku zysku do kosztu. */
export function play(level: LevelDef, team: TeamMember[], seed: number, opts: { reaction?: number; chaseSeal?: boolean } = {}) {
  const sim = new Sim(level, team, seed);
  const reaction = opts.reaction ?? 0.8;
  let think = 0;
  const dt = 1 / 20;
  while (sim.status === 'play') {
    sim.step(dt);
    think -= dt;
    sim.events.length = 0;
    if (think > 0) continue;
    think = reaction;

    for (const d of sim.demons) {
      if (d.moveCd > 0 || sim.t < d.bannedUntil) continue;
      const here = d.anchor ? sim.inRoom(d.anchor.room).filter(p => p.mood !== 'panic').length : 0;
      const wantSeal = opts.chaseSeal !== false && !sim.sealBroken && d === sim.demons[0];
      if (here > 0 || (wantSeal && d.anchor?.room === level.seal.room)) continue;
      const value = (a: Anchor) => sim.inRoom(a.room).filter(p => p.mood !== 'panic').reduce((s, p) => s + 1 + p.fear / 60, 0)
        + (opts.chaseSeal !== false && !sim.sealBroken && a.room === level.seal.room ? 2 : 0)
        - sim.demons.filter(o => o !== d && o.anchor?.room === a.room).length * 0.4;
      const best = sim.anchors.filter(a => sim.canInhabit(d.id, a)).sort((a, b) => value(b) - value(a))[0];
      if (best && value(best) > 0.9) sim.place(d.id, best.id);
    }

    let pick: { id: DemonId; i: number; v: number } | null = null;
    for (const d of sim.demons) for (let i = 0; i < 4; i++) {
      if (sim.refusal(d.id, i)) continue;
      const pw = DEMONS[d.id].powers[i];
      if (pw.effect === 'lure' || pw.effect === 'call') {
        if (sim.inRoom(d.anchor!.room).filter(p => p.mood !== 'panic').length < 2 && !sim.sealBroken && d.anchor!.room === level.seal.room) {
          const v = 1.4; if (!pick || v > pick.v) pick = { id: d.id, i, v };
        }
        continue;
      }
      let v = 0;
      const ppl = (pw.scope === 'one' ? sim.inRoom(d.anchor!.room) : sim.scopeRooms(pw, d.anchor!.room).flatMap(r => sim.inRoom(r))).filter(p => p.mood !== 'panic');
      const vals = ppl.map(p => { const e = sim.effect(pw, p); return e.fear * (1 + p.fear / 50) + e.unease * (p.unease < 60 ? 0.8 : 0.15); });
      v = pw.scope === 'one' ? Math.max(0, ...vals) : vals.reduce((a, b) => a + b, 0);
      v /= sim.cost(d, i);
      if (v > (sim.dread > 80 ? 0.6 : 1.2) && (!pick || v > pick.v)) pick = { id: d.id, i, v };
    }
    if (pick) sim.cast(pick.id, pick.i);
  }
  return sim;
}
