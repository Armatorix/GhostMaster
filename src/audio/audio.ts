import type { ChapterId, FxId } from '../data/types.ts';
import { Synth } from './synth.ts';

/** Cały dźwięk powstaje w przeglądarce: bez próbek i bez plików. Ta klasa pilnuje kontekstu i wyciszania, dźwięki robi Synth. */
export class Audio {
  private ac: AudioContext | null = null; private s: Synth | null = null; private timer = 0; private site: ChapterId | null = null; private stony = 0; private open = -1;
  muted = false; /** 0..1: strach w domu. Podnosi puls, dron i chór. */ tension = 0; /** 0..1: ile brakuje do świtu. Od zera w górę tyka zegar. */ dawn = 0;

  /** Wołać z obsługi kliknięcia. */
  start() {
    if (this.ac) { void this.ac.resume(); return; }
    try {
      const ac = (this.ac = new AudioContext()); this.s = new Synth(ac); this.s.out.gain.value = this.muted ? 0 : 1; this.s.ambience(this.site);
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
  /** Podkład, melodia i dalekie odgłosy rozdziału. null to sień z ekranu tytułowego. Można wołać wielokrotnie i przed start(). */
  ambience(id: ChapterId | null) { this.site = id; this.stony = 0; this.s?.ambience(id); }
  /** Otwarty nowy rozdział. */
  unlock() { this.on?.unlock(); }
  /** Ile rozdziałów jest otwartych. Wołać przy każdej zmianie ekranu: pierwszy raz tylko zapamiętuje, potem dzwoni, gdy przybył nowy. */
  chapters(n: number) { if (this.open >= 0 && n > this.open) this.unlock(); this.open = n; }
  /** Talizman pękł. Z demonem dzwoni triumfalnie, bez demona ucieka z niego samo powietrze. */
  seal(demon: boolean) { if (demon) this.on?.chime(); else this.on?.crack(); }
  petrify() { this.on?.petrify(); }
  unpetrify() { this.on?.unpetrify(); }
  /** Ilu ludzi jest teraz z kamienia. Wołać co klatkę: gdy liczba rośnie, ktoś kamienieje, a gdy maleje, kamień puszcza. */
  stones(n: number) { if (n > this.stony) this.petrify(); else if (n < this.stony) this.unpetrify(); this.stony = n; }
  banish() { this.on?.banish(); }
  bell() { this.on?.bell(); }
  rooster() { this.on?.rooster(); }
  whoosh() { this.on?.whoosh(); }
  soul() { this.on?.soul(); }
  fx(id: FxId) { this.on?.fx(id); }
}
