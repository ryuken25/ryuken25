// The visitor's own choices about Logi. In the first load, so keep it tiny.
export interface Prefs {
  show: boolean;
  sound: boolean;
}

const KEY = "wyna-logi";
let now: Prefs | null = null;
const subs = new Set<(p: Prefs) => void>();

function read(): Prefs {
  // someone saving data gets no guide unless they ask for one
  const thrifty = !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const p = { show: !thrifty, sound: false };
  try {
    Object.assign(p, JSON.parse(localStorage.getItem(KEY) || "{}"));
  } catch {}
  return p;
}

export const prefs = {
  get: () => (now ??= read()),
  set(p: Partial<Prefs>) {
    now = { ...prefs.get(), ...p };
    try {
      localStorage.setItem(KEY, JSON.stringify(now));
    } catch {}
    subs.forEach((f) => f(now!));
  },
  on(f: (p: Prefs) => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
};
