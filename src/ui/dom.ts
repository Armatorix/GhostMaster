type Kid = Node | string | null | undefined | false;
type Props = { class?: string; on?: Partial<Record<string, (e: Event) => void>>; [k: string]: unknown };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v as string;
    else if (k === 'on') for (const [ev, f] of Object.entries(v as Record<string, (e: Event) => void>)) el.addEventListener(ev, f);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}
/** Zmienia tekst tylko wtedy, gdy naprawdę się zmienił. */
export const text = (el: HTMLElement, s: string) => { if (el.textContent !== s) el.textContent = s; };
export const flag = (el: HTMLElement, cls: string, on: boolean) => { if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on); };
export const vary = (el: HTMLElement, name: string, v: string) => { if (el.style.getPropertyValue(name) !== v) el.style.setProperty(name, v); };

export function hourText(clock: number) {
  const m = Math.floor(clock * 60 / 5) * 5, hh = (22 + Math.floor(m / 60)) % 24;
  return `${String(hh).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
export function plural(n: number, one: string, few: string, many: string) {
  const d = n % 10, s = n % 100;
  return n === 1 ? one : d >= 2 && d <= 4 && (s < 12 || s > 14) ? few : many;
}
