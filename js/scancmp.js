// The scanned sheets next to what was read from them: system by system the piece of the page and under it the notes as
// they are in the app. A tap marks the bar in both. openCompare(box, { title, imgs, sc, live, bar, onEdit, onClose, menu })
import { loadOSMD } from './score.js';
import { layout, toMusicXML, evLen, VKEY, measNo } from './editor.js';

// bars that stand in one system of one page: [{ page, m0, m1, x0, x1, y0, y1, h }]; m1 included
export function systemsOf(bars) {
  const out = []; let c = null;
  (bars || []).forEach((b, m) => {
    if (!b || b.length < 4) { if (c) c.m1 = m; return; } // nothing was read in this bar: it belongs to the system before
    const st = b.slice(3), top = Math.min(...st.map((q) => q[1])), bot = Math.max(...st.map((q) => q[2])), h = st.reduce((a, q) => a + q[2] - q[1], 0) / st.length;
    if (!c || c.page !== b[0] || b[1] < c.x1 - h || top > c.y1 + h || bot < c.y0 - h) { c = { page: b[0], m0: m, m1: m, x0: b[1], x1: b[2], y0: top, y1: bot, h, at: {} }; out.push(c); }
    c.m1 = m; c.x0 = Math.min(c.x0, b[1]); c.x1 = Math.max(c.x1, b[2]); c.y0 = Math.min(c.y0, top); c.y1 = Math.max(c.y1, bot); c.at[m] = [b[1], b[2]];
  });
  return out;
}
// the bars m0 … m1 as a score of their own
export function excerpt(sc, m0, m1) {
  const L = layout(sc); if (m0 >= L.nMeas) return null; m1 = Math.min(m1, L.nMeas - 1);
  const t0 = L.mStart[m0], t1 = L.mStart[m1] + L.mLen[m1]; let gi = -1;
  const parts = sc.parts.map((p) => ({ ...p, staves: p.staves.map((s) => {
    gi++; let clef = s.clef, t = 0; for (const e of s.ev || []) { if (e.clef && t <= t0 + 0.5) clef = e.clef; t += evLen(e); if (t > t0 + 0.5) break; }
    const n = { ...s, clef };
    VKEY.forEach((k, v) => {
      if (!s[k]) return; const ev = L.pv[v][gi].filter((q) => q.t > t0 - 0.5 && q.t < t1 - 0.5).map((q) => {
        const e = JSON.parse(JSON.stringify(q.e)); if (!e.tup && !e.gr) { e.d = q.d; e.dots = q.dots; } delete e.gliss;
        if (!q.last && !e.rest) e.tie = true; if (!q.first) ['ch', 'chord', 'lyr', 'ly2', 'ly3', 'ly4', 'ly5', 'ly6', 'dyn', 'txt', 'reh', 'clef', 'slS', 'hp', 'ped', 'ott', 'rp'].forEach((x) => delete e[x]); if (!q.last) ['slE', 'hpE', 'pedE', 'ottE'].forEach((x) => delete e[x]); return e;
      });
      // what begins or ends in another system is left open
      for (const [a, b] of [['slS', 'slE'], ['hp', 'hpE'], ['ped', 'pedE'], ['ott', 'ottE']]) { let on = null; for (const e of ev) { if (e[b]) { if (on) on = null; else delete e[b]; } if (e[a]) { if (on) delete on[a]; on = e; } } if (on) delete on[a]; }
      const z = ev[ev.length - 1]; if (z && z.tie) delete z.tie;
      if (v && !ev.some((e) => !e.rest)) delete n[k]; else n[k] = ev;
    });
    return n;
  }) }));
  const meas = {}; for (const k of Object.keys(sc.meas || {})) if (+k >= m0 && +k <= m1) meas[k - m0] = { ...sc.meas[k] };
  if (meas[0]) { delete meas[0].time; delete meas[0].key; }
  const [beats, beatType] = L.mTime[m0], out = { ...sc, title: '', composer: '', subtitle: '', beats, beatType, fifths: L.mKey[m0], meas, parts }; delete out.scan; delete out.pickup; if (m0 === 0 && sc.pickup) out.pickup = sc.pickup;
  return out;
}

let host = null, osmd = null, line = Promise.resolve();
// one system as a picture: { svg, w, h, staff: height of a staff, bars: [[x0, x1] …] }
export const draw = (sc, m0, m1) => (line = line.catch(() => {}).then(async () => {
  const lib = await loadOSMD(), part = excerpt(sc, m0, m1); if (!part) return null;
  if (!host) { host = document.createElement('div'); host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:6000px;height:400px;overflow:hidden;visibility:hidden;contain:strict'; document.body.append(host); }
  if (!osmd) osmd = new lib.OpenSheetMusicDisplay(host, { backend: 'svg', autoResize: false, drawTitle: false, drawSubtitle: false, drawComposer: false, drawLyricist: false, drawCredits: false, drawPartNames: false, drawMeasureNumbers: false, autoBeam: false, coloringMode: 0, renderSingleHorizontalStaffline: true });
  const wait = () => new Promise((ok) => setTimeout(ok)); // loading and drawing in two steps: the page stays quick
  osmd.EngravingRules.MetronomeMarksDrawn = false; const xml = toMusicXML(part, {}); await wait(); await osmd.load(xml); osmd.zoom = 1; await wait(); osmd.render();
  const svg = host.querySelector('svg'), bars = [], pts = [], L = osmd.GraphicSheet.MeasureList || []; if (!svg) return null; let staff = 40;
  for (const row of L) { const gm = (row || []).find(Boolean), P = new Map(); for (const g of row || []) for (const e of (g && g.staffEntries) || []) { const t = Math.round(e.relInMeasureTimestamp.RealValue * 192), a = e.PositionAndShape.AbsolutePosition.x * 10; if (!P.has(t) || a < P.get(t)) P.set(t, a); } pts.push([...P].sort((a, b) => a[0] - b[0])); if (!gm) { bars.push(null); continue; } const p = gm.PositionAndShape, x = p.AbsolutePosition.x * 10; bars.push([x, x + p.Size.width * 10]); }
  let bb = null; for (const g of svg.children) { const r = g.getBBox && g.getBBox(); if (!r || !r.width || !r.height) continue; const z = bb || (bb = { a: 1e9, b: 1e9, c: -1e9, d: -1e9 }); z.a = Math.min(z.a, r.x); z.b = Math.min(z.b, r.y); z.c = Math.max(z.c, r.x + r.width); z.d = Math.max(z.d, r.y + r.height); }
  if (!bb) return null; const x = bb.a - 6, y = bb.b - 6, w = bb.c - bb.a + 12, h = bb.d - bb.b + 12, out = svg.cloneNode(true); svg.remove();
  out.removeAttribute('style'); out.setAttribute('viewBox', `${x} ${y} ${w} ${h}`); out.setAttribute('width', '100%'); out.setAttribute('height', '100%');
  return { svg: out, w, h, staff, bars: bars.map((b) => b && [(b[0] - x) / w, (b[1] - x) / w]), pts: pts.map((l) => l.map(([t, a]) => [t, (a - x) / w])) }; // pts: [ticks from the bar line, place] of everything that sounds or rests
}));

const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const ic = (i) => `<svg class="i"><use href="#i-${i}"/></svg>`;
export function openCompare(box, o) {
  let { sc } = o, ask = null, page = 0, z = innerWidth < 700 ? 1.7 : 1, sel = null, gone = false, run = 0, two = !!o.side;
  let SY, used, N, S0, DB, D;
  const know = () => {
    S0 = o.scan || sc.scan; SY = systemsOf(S0.bars); used = [...new Set(SY.map((s) => s.page))]; N = o.imgs.length;
    const okd = new Set((S0.ok || []).map((k) => k.split(':')).map((k) => k[1] + ':' + k[3])); DB = (S0.doubt || []).filter((d) => !okd.has(d[0] + ':' + d[1])); D = new Set(DB.map((d) => d[1]));
  };
  know();
  box.innerHTML = `<div class="sc-top"><button class="tbtn" data-c="x" title="Zurück" aria-label="Zurück">${ic('left')}</button><b class="sc-t"></b><button class="btn sc-ck" data-c="check" title="Offene Fragen beantworten und Noten berichtigen">${ic('check')} Prüfen</button>
    <span class="sc-pg"><button class="tbtn" data-c="prev" title="Seite zurück" aria-label="Seite zurück">${ic('left')}</button><span></span><button class="tbtn" data-c="next" title="Nächste Seite" aria-label="Nächste Seite">${ic('right')}</button></span>
    <button class="btn sc-sd" data-c="side"></button><span class="sc-z"><button class="tbtn" data-c="out" title="Kleiner" aria-label="Kleiner">−</button><button class="tbtn" data-c="in" title="Größer. Auch mit zwei Fingern" aria-label="Größer">+</button></span></div>
    <div class="sc-body" tabindex="0"></div><div class="sc-foot"><span></span><button class="btn primary" data-c="edit"></button></div>`;
  const q = (s) => box.querySelector(s), body = q('.sc-body'), foot = q('.sc-foot'); q('.sc-t').textContent = o.title || sc.title || 'Scan'; q('.sc-ck').classList.toggle('hidden', !o.onCheck);
  const show = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting && e.target.fill) { const f = e.target.fill; e.target.fill = null; f(); } }), { root: body, rootMargin: '400px 0px' });
  function first() { if (two || innerWidth < 700) return two ? 1 : 1.7; const s = SY[0], w = Math.min(1500, body.clientWidth - 20); return s ? Math.max(0.5, Math.min(1, (body.clientHeight - 40) / (((s.y1 - s.y0 + s.h * 3.5) * 1.95 * w) / (s.x1 - s.x0 + s.h * 3)))) : 1; }
  const no = (m) => measNo(layout(sc), m);
  function mark(m, scroll = false) {
    sel = m; box.querySelectorAll('.sc-m').forEach((n) => n.classList.toggle('on', +n.dataset.m === m)); foot.classList.toggle('on', m != null);
    if (m != null) { foot.firstElementChild.textContent = `Takt ${no(m)}${D.has(m) ? ' · unsicher gelesen' : ''}`; q('[data-c=edit]').textContent = 'Im Notensatz bearbeiten'; }
    if (scroll && m != null) { const n = box.querySelector(`.sc-m[data-m="${m}"]`); if (n) n.scrollIntoView({ block: 'center', inline: 'center' }); }
  }
  const zones = (pic, list) => list.forEach(([m, a, b], i) => { if (list[i + 1] && list[i + 1][1] > a) b = Math.min(b, list[i + 1][1]); const n = el('i', 'sc-m'); n.dataset.m = m; n.style.left = a * 100 + '%'; n.style.width = Math.max(0.5, (b - a) * 100) + '%'; n.classList.toggle('on', m === sel); pic.append(n); });
  const pager = () => { q('.sc-pg').classList.toggle('hidden', N < 2); q('.sc-pg > span').textContent = `${page + 1} / ${N}`; q('[data-c=prev]').disabled = !page; q('[data-c=next]').disabled = page >= N - 1; };
  function put() {
    const no0 = ++run; show.disconnect(); body.replaceChildren(); body.scrollTop = 0;
    pager();
    const im = o.imgs[page], L = SY.filter((s) => s.page === page);
    if (o.old) body.append(el('p', 'muted small sc-old', 'Im Stück wurden seit dem Erkennen Takte eingefügt oder gelöscht. Hier steht deshalb der Stand direkt nach dem Erkennen.'));
    if (!L.length) { const p = el('div', 'sc-sys'); p.append(el('p', 'muted small', 'Auf dieser Seite wurden keine Noten gelesen.')); body.append(p); const c = el('canvas', 'sc-full'); p.append(c); if (im) o.bitmap(im).then((m) => { if (run !== no0) return; c.width = im.w; c.height = im.h; c.getContext('2d').drawImage(m, 0, 0); if (m.close) m.close(); }).catch(() => {}); return; }
    L.forEach((s, i) => {
      const up = i ? (L[i - 1].y1 + s.y0) / 2 : 0, dn = i < L.length - 1 ? (s.y1 + L[i + 1].y0) / 2 : im.h, y0 = Math.max(0, Math.round(two ? up : Math.max(up, s.y0 - s.h * 2.2))), y1 = Math.min(im.h, Math.round(two ? dn : Math.min(dn, s.y1 + s.h * 2.2))), x0 = two ? 0 : Math.max(0, Math.round(s.x0 - s.h * 2.6)), x1 = two ? im.w : Math.min(im.w, Math.round(s.x1 + s.h * 1.2)), W = x1 - x0, H = y1 - y0;
      const a = no(s.m0), b = no(s.m1), d = el('div', 'sc-sys', `<small>${a === b ? 'Takt ' + a : `Takt ${a} – ${b}`}</small><div class="sc-pair"><div class="sc-in"><div class="sc-pic"><canvas></canvas></div><div class="sc-pic sc-new"><span class="muted small">Noten werden gezeichnet …</span></div></div></div>`), [p1, p2] = d.querySelectorAll('.sc-pic'), c = p1.querySelector('canvas'); p1.staff = (m, f) => { const l = (S0.bars[m] || []).slice(3), y = y0 + f * H; return l.length ? l.reduce((a, b) => (Math.abs(b[1] + b[2] - 2 * y) < Math.abs(a[1] + a[2] - 2 * y) ? b : a))[0] : null; };
      p1.style.aspectRatio = `${W} / ${H}`; zones(p1, Object.entries(s.at).map(([m, [l, r]]) => [+m, (l - x0) / W, (r - x0) / W])); p2.style.minHeight = '90px'; body.append(d);
      d.weak = () => {
        p1.querySelectorAll('.sc-weak').forEach((n) => n.remove());
        (ask || DB).forEach(([gi, m]) => { const r = s.at[m], t = r && S0.bars[m].slice(3).find((v) => v[0] === gi); if (!t) return; const n = el('i', 'sc-weak'), hh = s.h * 0.5; n.style.cssText = `left:${((r[0] - x0) / W) * 100}%;width:${((r[1] - r[0]) / W) * 100}%;top:${((t[1] - hh - y0) / H) * 100}%;height:${((t[2] - t[1] + 2 * hh) / H) * 100}%`; p1.prepend(n); });
        d.querySelectorAll('.sc-m').forEach((n) => { const on = !!ask && ask.some((q) => q[1] === +n.dataset.m); n.classList.toggle('ask', on); if (on) n.title = 'Hier ist noch eine Frage offen. Antippen'; else n.removeAttribute('title'); });
      };
      d.weak();
      d.fill = () => {
        c.width = W; c.height = H; o.bitmap(im, x0, y0, W, H).then((m) => { if (run === no0) c.getContext('2d').drawImage(m, 0, 0); if (m.close) m.close(); }).catch((e) => console.warn('Blatt:', e));
        d.notes();
      };
      d.notes = () => {
        const mine = (d.no = (d.no || 0) + 1); d.was = JSON.stringify(excerpt(sc, s.m0, s.m1)); d.sys = s;
        draw(sc, s.m0, s.m1).then((r) => {
          if (run !== no0 || d.no !== mine) return; if (!r) { p2.firstElementChild.textContent = 'Diese Takte gibt es im Stück nicht mehr.'; return; }
          // as wide as the sheet, but with staves at most half as large again as there
          const wide = Math.min(1, (r.w * (s.h / r.staff) * 1.5) / W);
          // side by side: the notes stand at the height of the system they belong to
          if (two) { const h = (r.h / r.w) * wide * W, mid = (s.y0 + s.y1) / 2 - y0; p2.style.marginTop = Math.max(0, Math.min(H - h, mid - h / 2)) / W * 100 + '%'; } p2.replaceChildren(r.svg); p2.style.minHeight = ''; p2.style.width = wide * 100 + '%'; p2.style.aspectRatio = `${r.w} / ${r.h}`; zones(p2, r.bars.flatMap((v, k) => (v ? [[s.m0 + k, v[0], v[1]]] : []))); d.weak();
        }).catch((e) => { console.warn('Vergleich:', e); if (run === no0) p2.firstElementChild.textContent = 'Diese Takte ließen sich nicht zeichnen.'; });
      };
      show.observe(d);
    });
  }
  // the piece was changed: only the systems with other notes are drawn again
  const refresh = (n) => { sc = n; for (const d of body.children) if (d.sys && d.was !== JSON.stringify(excerpt(sc, d.sys.m0, d.sys.m1))) d.notes(); };
  // more pages were read meanwhile: what is in view stays where it is
  const more = (n, scan, imgs) => {
    const was = JSON.stringify(SY.filter((s) => s.page === page)), top = body.scrollTop; o.scan = scan; o.imgs = imgs; sc = n; know(); pager();
    if (JSON.stringify(SY.filter((s) => s.page === page)) === was) refresh(n); else { put(); body.scrollTop = top; if (sel != null) mark(sel); }
  };
  const zoom = (n, cx = null) => { n = Math.max(0.4, Math.min(6, n)); const P = [...box.querySelectorAll('.sc-pair')], at = P.map((p) => (p.scrollLeft + (cx ?? p.clientWidth / 2)) / p.scrollWidth), top = body.scrollTop / Math.max(1, body.scrollHeight); z = n; box.style.setProperty('--sc-z', z); P.forEach((p, i) => { p.scrollLeft = at[i] * p.scrollWidth - (cx ?? p.clientWidth / 2); }); body.scrollTop = top * body.scrollHeight; };
  // sheet and notes one below the other or side by side like two pages
  function side(on) {
    if (on != null && on !== two) { two = on; if (o.onSide) o.onSide(two); const m = sel; z = first(); box.style.setProperty('--sc-z', z); face(); put(); if (m != null) mark(m, true); }
    return two;
  }
  const face = () => { const b = q('[data-c=side]'); box.classList.toggle('sc-two', two); b.innerHTML = `${ic(two ? 'rows' : 'cols')}<span>${two ? 'Untereinander' : 'Nebeneinander'}</span>`; b.title = two ? 'Blatt und Noten Zeile für Zeile untereinander' : 'Links das Blatt, rechts die gelesenen Noten'; b.setAttribute('aria-label', b.title); };
  const go = (p) => { page = Math.max(0, Math.min(N - 1, p)); mark(null); put(); };
  const to = (m) => { const s = SY.find((x) => m >= x.m0 && m <= x.m1); page = s ? s.page : used[0] || 0; put(); mark(s ? m : null, true); };
  box.onclick = (e) => {
    const b = e.target.closest('[data-c]'); if (!b) { const m = e.target.closest('.sc-m'); if (m && o.onPick && o.onPick(+m.dataset.m, m.parentNode.staff ? m.parentNode.staff(+m.dataset.m, (e.clientY - m.parentNode.getBoundingClientRect().top) / m.parentNode.offsetHeight) : null)) return; if (m) mark(+m.dataset.m === sel ? null : +m.dataset.m); return; }
    const c = b.dataset.c; if (c === 'x') o.onClose(); else if (c === 'check') o.onCheck(); else if (c === 'prev' || c === 'next') go(page + (c === 'next' ? 1 : -1)); else if (c === 'in' || c === 'out') zoom(z * (c === 'in' ? 1.35 : 1 / 1.35)); else if (c === 'edit') o.onEdit(sel); else if (c === 'side') side(!two);
  };
  body.onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = page + (e.key === 'ArrowRight' ? 1 : -1); if (n >= 0 && n < N) go(n); e.preventDefault(); } };
  body.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); zoom(z * Math.exp(-e.deltaY / 300)); } }, { passive: false });
  let g = null; const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  body.addEventListener('touchstart', (e) => { g = e.touches.length === 2 ? [dist(e.touches), z] : null; }, { passive: true });
  body.addEventListener('touchmove', (e) => { if (g && e.touches.length === 2) { e.preventDefault(); zoom((g[1] * dist(e.touches)) / Math.max(20, g[0]), (e.touches[0].clientX + e.touches[1].clientX) / 2 - body.getBoundingClientRect().left); } }, { passive: false });
  // one finger sideways: to the next page, as long as the line itself has nothing more to scroll
  let sw = null;
  body.addEventListener('touchstart', (e) => { const t = e.touches[0], p = t.target.closest && t.target.closest('.sc-pair'); sw = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, l: !p || p.scrollLeft < 3, r: !p || p.scrollLeft + p.clientWidth > p.scrollWidth - 3 } : null; }, { passive: true });
  body.addEventListener('touchend', (e) => { if (!sw || e.touches.length) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y, on = dx < 0 ? sw.r && page < N - 1 : sw.l && page > 0; sw = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && on) go(page + (dx < 0 ? 1 : -1)); }, { passive: true });
  box.classList.remove('hidden');
  // on a large screen sheet and notes of a system are both in view at first
  face(); z = first();
  box.style.setProperty('--sc-z', z);
  if (o.bar != null) to(o.bar); else go(used[0] || 0); body.focus({ preventScroll: true });
  return { id: o.id, refresh, more, side, flags: (l) => { ask = l; for (const d of body.children) if (d.weak) d.weak(); }, page: () => page, at: (m, again) => { if (m === sel && !again) return; const s = SY.find((x) => m >= x.m0 && m <= x.m1); if (s && s.page === page) mark(m, true); else to(m); }, close() { if (gone) return; gone = true; run++; show.disconnect(); box.classList.add('hidden'); box.replaceChildren(); }, bar: () => sel ?? (SY.find((s) => s.page === page) || { m0: 0 }).m0 };
}
