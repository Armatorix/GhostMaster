import type { FxId } from '../data/types.ts';
import { Synth } from './synth.ts';

/** Cały dźwięk powstaje w przeglądarce: bez próbek i bez plików. Ta klasa pilnuje kontekstu i wyciszania, dźwięki robi Synth. */
export class Audio {
  private ac: AudioContext | null = null; private s: Synth | null = null; private timer = 0;
  muted = false; /** 0..1: strach w domu. Podnosi puls, dron i chór. */ tension = 0; /** 0..1: ile brakuje do świtu. Od zera w górę tyka zegar. */ dawn = 0;

  /** Wołać z obsługi kliknięcia. */
  start() {
    if (this.ac) { void this.ac.resume(); return; }
    try {
      const ac = (this.ac = new AudioContext()); this.s = new Synth(ac); this.s.out.gain.value = this.muted ? 0 : 1;
      this.timer = window.setInterval(() => { const s = this.s; if (!s || ac.state !== 'running') return; s.tension = this.tension; s.dawn = this.dawn; s.run(ac.currentTime + 0.35); }, 110);
    } catch { this.ac = null; this.s = null; }
  }
  setMuted(m: boolean) { this.muted = m; if (this.ac && this.s) this.s.out.gain.setTargetAtTime(m ? 0 : 1, this.ac.currentTime, 0.05); }
  sleep(hidden: boolean) { if (this.ac) void (hidden ? this.ac.suspend() : this.ac.resume()); }
  stop() { clearInterval(this.timer); void this.ac?.close(); this.ac = null; this.s = null; }
  /** Liczba grających źródeł (test w przeglądarce). */
  get live() { return this.s?.live ?? 0; }

  /** Uśpiony albo wyciszony kontekst nie dostaje nowych dźwięków, więc nic się nie nawarstwia. */
  private get on() { return this.ac?.state === 'running' && !this.muted ? this.s : null; }
  click() { this.on?.click(); }
  nope() { this.on?.nope(); }
  place() { this.on?.place(); }
  scream(seed: number) { this.on?.scream(seed); }
  gasp() { this.on?.gasp(); }
  door() { this.on?.door(); }
  light() { this.on?.light(); }
  chime() { this.on?.chime(); }
  banish() { this.on?.banish(); }
  bell() { this.on?.bell(); }
  rooster() { this.on?.rooster(); }
  whoosh() { this.on?.whoosh(); }
  soul() { this.on?.soul(); }
  fx(id: FxId) { this.on?.fx(id); }
}
