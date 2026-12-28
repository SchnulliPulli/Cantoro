// Only for older devices (iOS 15 to 16.3, Chrome before 111 on Windows 7 and 8): what their browser does not know yet.
// index.html loads this file before the app, and only where something is missing.
const def = (o, k, f) => { if (o && !o[k]) Object.defineProperty(o, k, { value: f, writable: true, configurable: true }); };
for (const C of [Array, String, Object.getPrototypeOf(Uint8Array)]) def(C.prototype, 'at', function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; });
def(window, 'structuredClone', (o) => { // plain data, lists, bytes: more is never copied here
  const seen = new Map(), go = (x) => {
    if (!x || typeof x !== 'object') return x; if (seen.has(x)) return seen.get(x); if (x instanceof ArrayBuffer || (ArrayBuffer.isView(x) && x.slice)) return x.slice(0); if (x instanceof Date) return new Date(x);
    const y = Array.isArray(x) ? [] : x instanceof Map ? new Map() : x instanceof Set ? new Set() : {}; seen.set(x, y);
    if (x instanceof Map) x.forEach((v, k) => y.set(go(k), go(v))); else if (x instanceof Set) x.forEach((v) => y.add(go(v))); else for (const k of Object.keys(x)) y[k] = go(x[k]); return y;
  };
  return go(o);
});
def(AbortSignal, 'timeout', (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; });
def(CanvasRenderingContext2D.prototype, 'roundRect', function (x, y, w, h, r) {
  const l = [].concat(r === undefined ? 0 : r), most = Math.min(Math.abs(w), Math.abs(h)) / 2, [a, b = a, c = a, d = b] = l.map((v) => Math.max(0, Math.min(v, most)));
  this.moveTo(x + a, y); this.arcTo(x + w, y, x + w, y + h, b); this.arcTo(x + w, y + h, x, y + h, c); this.arcTo(x, y + h, x, y, d); this.arcTo(x, y, x + w, y, a); this.closePath();
});

// mixed colours: worked out here and written into the style sheet
const link = document.querySelector('link[rel=stylesheet][href*="style.css"]');
if (link && !(window.CSS && CSS.supports('color', 'color-mix(in srgb, red 50%, blue)'))) {
  try {
    const css = await (await fetch(link.href)).text(), probe = document.createElement('i'), st = document.createElement('style');
    const rgba = (c) => { if (c === 'transparent') return null; probe.style.color = ''; probe.style.color = c; const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] === undefined ? 1 : m[3]]; };
    const mix = (all, a, p, b) => {
      const A = rgba(a), B = rgba(b) || [0, 0, 0, 0], k = p / 100, o = A[3] * k + B[3] * (1 - k); if (!o) return 'transparent';
      return `rgba(${[0, 1, 2].map((i) => Math.round((A[i] * A[3] * k + B[i] * B[3] * (1 - k)) / o)).join(', ')}, ${+o.toFixed(3)})`;
    };
    const C = '(var\\([^()]*\\)|#[0-9a-fA-F]+|transparent)';
    const paint = () => {
      document.documentElement.append(probe);
      st.textContent = css.replace(new RegExp(`color-mix\\(in srgb, ${C} ([\\d.]+)%, ${C}\\)`, 'g'), mix).replace(/color-mix\(in srgb, var\([^()]*\) calc\([^()]*\([^()]*\)[^()]*\), transparent\)/g, 'transparent')
        // the line of a slider: the picture frame it is drawn with elsewhere is not shown here
        + '\ninput[type=range]::-webkit-slider-runnable-track { background: linear-gradient(var(--track), var(--track)) center / 100% 4px no-repeat; }';
      probe.remove();
    };
    paint(); link.after(st); link.remove();
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); // light and dark
  } catch (e) { console.warn('Farben:', e); }
}
