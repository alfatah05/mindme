// ID baru gaya mockup: prefix + Date.now().toString(36). Dijamin naik (tidak bentrok bila dipanggil di ms yang sama).
let last = 0;

export function newId(prefix: 'h' | 'n' | 'f' | 'r'): string {
  let t = Date.now();
  if (t <= last) t = last + 1;
  last = t;
  return prefix + t.toString(36);
}
