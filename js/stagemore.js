// The overlay of the view "Singen & Aufführen", the performance mode with its quick keys, and what a singer or player wants
// on the stand besides: all pages at a glance, layers, notes, buttons on the sheet, printing with annotations, excerpts.
export const MORE_ACTIONS = [['metro', 'Metronom an / aus'], ['tones', 'Anfangstöne angeben'], ['note', 'Notiz zeigen'], ['night', 'Nachtansicht an / aus'], ['first', 'Zum Anfang'], ['last', 'Zum Ende'], ['markn', 'Nächste gemerkte Stelle'], ['markp', 'Vorige gemerkte Stelle'], ['klav', 'Kleines Klavier an / aus'], ['draw', 'Einzeichnen an / aus'], ['perf', 'Aufführmodus an / aus']];
const ZONES = [['tl', 'Ecke oben links'], ['tr', 'Ecke oben rechts'], ['bl', 'Ecke unten links'], ['two', 'Mit zwei Fingern tippen'], ['three', 'Mit drei Fingern tippen']];
const BTN = [['play', 'Mitlaufen: Start / Pause', 'play'], ['track', 'Tonspur abspielen', 'wave'], ['tones', 'Anfangstöne angeben', 'fork'], ['tone', 'Einen Ton angeben', 'fork'], ['metro', 'Metronom an / aus', 'metro'], ['say', 'Notiz zeigen', 'note'], ['mark', 'Zu einer gemerkten Stelle', 'pin'], ['first', 'Zum Anfang', 'up'], ['last', 'Zum Ende', 'down'], ['piece', 'Anderes Stück öffnen', 'music'], ['song', 'Nächstes Stück der Setliste', 'next'], ['url', 'Internetseite öffnen', 'share']];

/** pages from a text like "1, 3, 5-7" (counted from 1) */
export function ranges(t, n) { const o = []; for (const q of String(t).split(/[,;\s]+/).filter(Boolean)) { const m = /^(\d+)(?:[-–](\d+))?$/.exec(q); if (!m) return null; const a = +m[1], b = +(m[2] || m[1]); if (a < 1 || b < 1 || a > n || b > n) return null; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) o.push(i - 1); } return o.length ? o : null; }

export function setupMore({ V, R, act, small, metro, bpm, beats, hush, tonesNow, nameOf, ring, store, settings, save, pop, dialog, toast, esc, ico, look, song, sing, playTrack, pedalDialog }) {
  const root = V.root, el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; root.appendChild(d); return d; }, q = (s) => root.querySelector(s);
  // ---------- overview: slider with a look ahead ----------
  const foot = q('.dv-foot');
  const S = foot.querySelector('input'), pre = foot.querySelector('.df-pre'); let preRun = 0;
  const pageNo = (cur) => { S.max = V.pages.length; S.value = cur + 1; S.disabled = V.pages.length < 2; foot.querySelector('.df-n').textContent = `${cur + 1}${V.paged && V.cols === 2 && cur + 1 < V.pages.length ? '–' + (cur + 2) : ''} / ${V.pages.length}`; };
  S.oninput = async () => { const i = S.value - 1, P = V.pages[i], run = ++preRun; if (!P) return; pre.classList.remove('hidden'); { const r = S.getBoundingClientRect(), f = foot.getBoundingClientRect(); pre.style.left = Math.max(66, Math.min(f.width - 86, r.left - f.left - 10 + r.width * (V.pages.length > 1 ? i / (V.pages.length - 1) : 0.5))) + 'px'; } if (!pre.firstChild) pre.innerHTML = '<b></b><i></i>'; pre.querySelector('b').textContent = `Seite ${i + 1}`; const c = await small({ p: P.src, r: P.rot, c: P.c }, 200).catch(() => null); if (c && run === preRun) pre.querySelector('i').replaceChildren(c); };
  S.onchange = () => { preRun++; pre.classList.add('hidden'); V.goTo(S.value - 1, 0, true); };
  // what is running is marked, the title says where in the set list we are
  const mark = () => {
    const on = { run: R.on || R.wait, metro: metro.running && !R.wait }; for (const k in on) q(`.df-b [data-a=${k}]`).classList.toggle('on', !!on[k]);
    const s = sing.setPos(), t = q('.dv-title'), r = V.rec || {}; t.firstElementChild.textContent = (s && s.song && sing.setPiece() === r.id && s.song) || r.name || ''; t.lastElementChild.textContent = s ? `${s.name} · ${s.n} / ${s.of}` : (r.id && !r.home && r.meta ? sing.line(r).filter((x) => x[0] !== '★')[0] : '') || '';
    root.querySelectorAll('.df-set').forEach((b) => b.classList.toggle('hidden', !s));
  };
  const over = (on) => { mark(); if (on) { quickHide(); pageNo(V.cur || 0); } const b = q('.dv-full'); b.title = V.stage ? 'Vollbild beenden' : 'Vollbild: das Blatt füllt den Bildschirm, ein Tipp in die Mitte zeigt die Bedienung'; b.querySelector('.i use').setAttribute('href', V.stage ? '#i-x' : '#i-expand'); };
  foot.addEventListener('click', () => { setTimeout(mark, 60); setTimeout(mark, 700); });
  // everything that floats keeps clear of the bars
  { const tools = q('.dv-tools'), h = q('.dt-h'), b = q('.dt-b'), top = q('.dv-top'), put = () => { const split = getComputedStyle(tools).display === 'contents', side = root.closest('#app.side') && !V.stage; root.style.setProperty('--dv-top', (side ? 0 : top.offsetHeight || (split ? h.offsetHeight : tools.offsetHeight)) + 'px'); root.style.setProperty('--dv-foot', (side ? 0 : foot.offsetHeight || (split ? b.offsetHeight : 0)) + 'px'); }, ro = new ResizeObserver(put); for (const x of [tools, h, b, top, foot, root]) ro.observe(x); }
  // ---------- quick keys at the lower right ----------
  const quick = el('dv-quick', `<div class="dq-l hidden"></div><button class="dq-h" title="Schnellwahl">${ico('grid')}</button>`), QL = quick.firstElementChild; let qt = 0;
  const quickHide = () => { QL.classList.add('hidden'); clearTimeout(qt); }, quickStay = () => { clearTimeout(qt); qt = setTimeout(quickHide, 5000); };
  function quickDraw() {
    const set = sing.next() != null, on = { play: R.on || R.wait, metro: metro.running && !R.wait, night: settings.paper === 'night', perf: V.perf }, own = settings.quick && settings.quick !== 'rec' ? settings.quick : 'night', name = [...MORE_ACTIONS, ['link', 'Nächster Sprung']].find((x) => x[0] === own) || MORE_ACTIONS[3], pic = { night: 'moon', note: 'note', first: 'up', last: 'down', markn: 'pin', markp: 'pin', link: 'right', metro: 'metro', tones: 'fork', perf: 'lock' };
    const L = [['play', on.play ? 'pause' : 'play', 'Mitlaufen'], ['tones', 'fork', 'Anfangstöne'], ['metro', 'metro', 'Metronom'], ...(V.view.note ? [['note', 'note', 'Notiz']] : []), ...(set ? [['back', 'prev', 'Voriges Stück'], ['song', 'next', 'Nächstes Stück']] : []), ...(['play', 'tones', 'metro', 'perf'].includes(own) || own === 'note' && V.view.note ? [] : [[own, pic[own] || 'check', name[1]]]), ['perf', on.perf ? 'lock' : 'lock', on.perf ? 'Aufführmodus beenden' : 'Aufführmodus']];
    QL.innerHTML = L.map(([a, i, t]) => `<button data-q="${a}" class="${on[a] ? 'on' : ''}" title="${t}">${ico(i)}<small>${t}</small></button>`).join('');
  }
  quick.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (e.target.closest('.dq-h')) { if (QL.classList.contains('hidden')) { quickDraw(); QL.classList.remove('hidden'); quickStay(); } else quickHide(); return; } if (!b) return; act(b.dataset.q); if (/^(song|back|perf)$/.test(b.dataset.q)) quickHide(); else { quickDraw(); quickStay(); } });
  // ---------- note of the piece ----------
  const card = el('dv-note hidden'); let ct = 0; card.onclick = () => card.classList.add('hidden');
  function say(t, s = 0) { clearTimeout(ct); if (!t) { card.classList.add('hidden'); return; } card.innerHTML = `${ico('note')}<p>${esc(t).replace(/\n/g, '<br>')}</p>`; card.classList.remove('hidden'); if (s) ct = setTimeout(() => card.classList.add('hidden'), s * 1000); }
  function noteDialog() {
    const n = V.view.note || { t: '', show: 1, s: 0 };
    dialog('Notiz zum Stück', `<textarea rows="5" maxlength="2000" class="nt-t" placeholder="z. B. Strophe 2 nur Frauen, danach Solo">${esc(n.t)}</textarea><label class="sw"><input type="checkbox" data-on${n.show ? ' checked' : ''}> <span>Beim Öffnen zeigen</span></label><label class="srow">Ausblenden <select>${[[0, 'erst beim Antippen'], [4, 'nach 4 Sekunden'], [10, 'nach 10 Sekunden'], [20, 'nach 20 Sekunden']].map(([k, t]) => `<option value="${k}"${k === n.s ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`, (d) => { const t = d.querySelector('.nt-t').value.trim(); V.saveView({ note: t ? { t, show: d.querySelector('[data-on]').checked ? 1 : 0, s: +d.querySelector('select').value } : null }); if (t) toast('Notiz gespeichert.', 1200); });
  }
  // ---------- programs of a keyboard or synthesizer that belong to the piece ----------
  function midiDialog() {
    const num = (k, v, lo, hi, t) => `<label>${t}<input type="number" data-k="${k}" min="${lo}" max="${hi}" value="${v ?? ''}"></label>`;
    const row = (q) => `<div class="mi-r"><select data-k="t" aria-label="Art"><option value="pc"${q.t === 'pc' ? ' selected' : ''}>Klang (Programm)</option><option value="cc"${q.t === 'cc' ? ' selected' : ''}>Regler</option></select>${num('ch', q.ch || 1, 1, 16, 'Kanal')}${q.t === 'pc' ? num('v', q.v || 1, 1, 128, 'Programm') + num('msb', q.msb, 0, 127, 'Bank MSB') + num('lsb', q.lsb, 0, 127, 'LSB') : num('no', q.no ?? 7, 0, 127, 'Regler') + num('v', q.v ?? 100, 0, 127, 'Wert')}<button class="mini" data-del title="Entfernen">${ico('trash')}</button></div>`;
    const read = (d) => [...d.querySelectorAll('.mi-r')].map((r) => { const o = {}; r.querySelectorAll('[data-k]').forEach((x) => { if (x.value !== '') o[x.dataset.k] = x.dataset.k === 't' ? x.value : +x.value; }); return o; }).filter((o) => o.v != null);
    const L0 = V.view.midi && V.view.midi.length ? V.view.midi : [{ t: 'pc', ch: 1, v: 1 }], d = dialog('MIDI beim Öffnen senden', `<p class="muted small">Stellt am angeschlossenen Klavier oder Synthesizer den passenden Klang ein, sobald dieses Stück aufgeht.</p><div class="mi-l">${L0.map(row).join('')}</div><div class="row-inline"><button class="mini" data-add>${ico('plus')} Befehl</button><button class="mini" data-try>${ico('play')} Jetzt senden</button></div>`, (x) => { const l = read(x); V.saveView({ midi: l.length ? l : null }); });
    d.addEventListener('click', async (e) => { const r = e.target.closest('.mi-r'); if (e.target.closest('[data-add]')) d.querySelector('.mi-l').insertAdjacentHTML('beforeend', row({ t: 'pc', ch: 1, v: 1 })); else if (r && e.target.closest('[data-del]')) r.remove(); else if (e.target.closest('[data-try]')) { const n = await sing.midi(read(d)).catch(() => 0); toast(n ? 'Gesendet.' : 'Kein MIDI-Gerät mit Eingang gefunden.', 2200); } });
    d.addEventListener('change', (e) => { if (e.target.dataset.k === 't') { const r = e.target.closest('.mi-r'); r.outerHTML = row(e.target.value === 'pc' ? { t: 'pc', ch: 1, v: 1 } : { t: 'cc', ch: 1, no: 7, v: 100 }); } });
  }
  // ---------- all pages ----------
  function overview() {
    const d = document.createElement('div'), M = V.view.marks || []; d.className = 'modal lib-dlg pg-dlg ov-dlg';
    d.innerHTML = `<div class="modal-card"><h3>Alle Seiten</h3><div class="pg-grid">${V.pages.map((P) => `<button class="pg-i${P.i === V.cur ? ' on' : ''}" data-i="${P.i}"><div class="pg-pic" style="aspect-ratio:${P.ratio}"></div><b>${P.i + 1}</b><small>${M.filter((m) => m.p === P.src).map((m) => esc(m.n)).join(' · ')}</small></button>`).join('')}</div><div class="row-inline end"><button class="btn" data-order>Seiten ordnen …</button><span style="flex:1"></span><button class="btn" data-x>Schließen</button></div></div>`;
    document.body.appendChild(d); const io = new IntersectionObserver((L) => { for (const x of L) if (x.isIntersecting) { io.unobserve(x.target); queue.push(x.target); } work(); }, { root: d.querySelector('.pg-grid'), rootMargin: '200px' }), queue = []; let busy = false;
    const work = async () => { if (busy) return; busy = true; while (queue.length && d.isConnected) { const t = queue.shift(), P = V.pages[+t.dataset.i]; if (!P) continue; try { t.firstElementChild.replaceChildren(await small({ p: P.src, r: P.rot, c: P.c }, 220)); } catch (e) { /* page stays empty */ } } busy = false; };
    d.querySelectorAll('.pg-i').forEach((x) => io.observe(x)); const now = d.querySelector('.pg-i.on'); if (now) now.scrollIntoView({ block: 'center' });
    d.onclick = (e) => { const p = e.target.closest('.pg-i'); if (p) { V.goTo(+p.dataset.i, 0, true); V.setOver(false); } if (e.target.closest('[data-order]')) { d.remove(); io.disconnect(); api.order(); return; } if (p || e.target === d || e.target.closest('[data-x]')) { d.remove(); io.disconnect(); } };
  }
  // ---------- layers of annotations ----------
  function layers() {
    const L = (V.view.layers && V.view.layers.length ? V.view.layers : [{ i: 0, n: 'Ebene 1' }]).map((x) => ({ ...x })), count = (i) => Object.values(V.ann).reduce((s, l) => s + (l || []).filter((a) => (a.l || 0) === i).length, 0); let cur = V.layer(); const gone = [];
    const put = () => { V.saveView({ layers: L.length === 1 && !L[0].i && !L[0].off && L[0].n === 'Ebene 1' ? null : L.map((x) => { const n = { ...x }; if (!n.off) delete n.off; return n; }), lay: cur || null }); V.select(null); V.pages.forEach((P) => P.rendered && V.drawAnn(P)); };
    const row = () => L.map((x) => `<div class="ly-r" data-i="${x.i}"><button class="mini" data-a="eye" title="${x.off ? 'Einblenden' : 'Ausblenden'}" aria-pressed="${!x.off}">${ico(x.off ? 'x' : 'eye')}</button><button class="ly-n${x.i === cur ? ' on' : ''}" data-a="cur" title="Auf dieser Ebene schreiben">${esc(x.n)}<small>${count(x.i)}${x.i === cur ? ' · hier wird geschrieben' : ''}</small></button><button class="mini" data-a="name" title="Umbenennen">${ico('pen')}</button>${L.length > 1 ? `<button class="mini" data-a="del" title="Löschen">${ico('trash')}</button>` : ''}</div>`).join('');
    const d = dialog('Ebenen', `<p class="muted small">Zum Beispiel eine Ebene je Dirigent, Konzert oder Stimme. Ausgeblendetes bleibt gespeichert.</p><div class="ly-l">${row()}</div><button class="mini" data-new>${ico('plus')} Neue Ebene</button>`, () => { }), B = d.querySelector('.ly-l');
    d.querySelector('[data-x]').remove(); d.querySelector('[data-ok]').textContent = 'Fertig';
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-new]')) { const n = prompt('Name der Ebene:', `Ebene ${L.length + 1}`); if (!n || !n.trim()) return; cur = Math.max(...L.map((x) => x.i)) + 1; L.push({ i: cur, n: n.trim().slice(0, 40) }); }
      else { const b = e.target.closest('[data-a]'); if (!b) return; const k = L.findIndex((x) => x.i === +b.closest('.ly-r').dataset.i), x = L[k], a = b.dataset.a; if (a === 'eye') x.off = x.off ? 0 : 1; else if (a === 'cur') { cur = x.i; x.off = 0; } else if (a === 'name') { const n = prompt('Name der Ebene:', x.n); if (n && n.trim()) x.n = n.trim().slice(0, 40); } else if (a === 'del') { const c = count(x.i); if (c && !confirm(`Ebene „${x.n}“ mit ${c} Zeichen löschen?`)) return; V.pushUndo(); for (const p in V.ann) if (Array.isArray(V.ann[p])) V.ann[p] = V.ann[p].filter((q) => (q.l || 0) !== x.i); L.splice(k, 1); if (cur === x.i) cur = L[0].i; } }
      B.innerHTML = row(); put();
    });
  }
  // ---------- buttons on the sheet ----------
  const btns = () => V.view.btns || [], bname = (B) => B.n || (BTN.find((x) => x[0] === B.a) || ['', '?'])[1];
  function face(b, B, k) { b.innerHTML = `${ico((BTN.find((x) => x[0] === B.a) || [0, 0, 'check'])[2])}${B.n ? `<span>${esc(B.n)}</span>` : ''}`; b.title = bname(B); b.onclick = () => press(B); b.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); if (!V.perf) edit(b, k); }; }
  function press(B) {
    const a = B.a, v = B.v; if (a === 'tone') ring([+v || 60]); else if (a === 'say') say(v, 0); else if (a === 'track') playTrack(v); else if (a === 'piece') sing.open(v, B.pg); else if (a === 'mark') { const m = (V.view.marks || []).find((x) => x.n === v); if (m) V.goSrc(m.p, m.x ?? 0.5, m.y || 0); else toast('Diese Stelle gibt es nicht mehr.'); }
    else if (a === 'url') window.open(v, '_blank', 'noopener'); else act(a);
  }
  const place = (B, k) => { V.setOver(false); V.setTool('link'); toast('Tippe auf die Stelle für den Knopf.', 3500); V.onPick = (P, [x, y]) => { B.b = [P.src, +x.toFixed(4), +y.toFixed(4)]; const l = btns().slice(); if (k == null) l.push(B); else l[k] = B; V.saveView({ btns: l }); V.placePins(); V.onPick = null; V.setTool('none'); }; };
  const edit = (at, k) => { const B = btns()[k]; pop(at, [esc(bname(B)), ['play', 'Auslösen', '', () => press(B)], ['pen', 'Ändern …', '', () => btnDialog(k)], ['hand', 'Verschieben', '', () => place({ ...B }, k)], ['trash', 'Löschen', '', () => { const l = btns().filter((_, i) => i !== k); V.saveView({ btns: l.length ? l : null }); V.placePins(); }]]); };
  function btnMenu(at) { const l = btns(); if (!l.length) { btnDialog(); return; } pop(at, ['Knöpfe auf dem Blatt', ...l.map((B, k) => [(BTN.find((x) => x[0] === B.a) || [0, 0, 'check'])[2], esc(bname(B)), '', () => setTimeout(() => edit(at, k))]), '-', ['plus', 'Neuer Knopf …', '', () => btnDialog()]]); }
  async function btnDialog(k = null) {
    const B = k == null ? { a: 'play' } : { ...btns()[k] }, recs = (await sing.recs()).slice().sort((a, b) => a.name.localeCompare(b.name, 'de')), snd = (await store.all('recordings').catch(() => [])).filter((r) => r.kind === 'audio' && r.blob);
    const opt = (l, v) => l.map(([x, t]) => `<option value="${esc(x)}"${String(x) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join(''), field = (a) => (a === 'tone' ? `<label class="srow">Ton <select data-v>${opt(Array.from({ length: 49 }, (_, i) => [84 - i, nameOf(84 - i)]), B.v || 69)}</select></label>` : a === 'say' ? `<label class="srow">Text <input data-v maxlength="300" value="${esc(B.a === a ? B.v : '')}"></label>` : a === 'url' ? `<label class="srow">Adresse <input data-v type="url" placeholder="https://" value="${esc(B.a === a ? B.v : '')}"></label>` : a === 'track' ? (snd.length ? `<label class="srow">Aufnahme <select data-v>${opt(snd.map((r) => [r.id, r.name]), B.v)}</select></label>` : '<p class="muted small">Es gibt noch keine Tonaufnahme. Füge zuerst unter „Mitlaufen“ eine hinzu.</p>') : a === 'mark' ? ((V.view.marks || []).length ? `<label class="srow">Stelle <select data-v>${opt(V.view.marks.map((m) => [m.n, m.n]), B.v)}</select></label>` : '<p class="muted small">Merke dir zuerst unter „Stellen“ eine Stelle.</p>') : a === 'piece' ? `<label class="srow">Stück <select data-v>${opt(recs.map((r) => [r.id, r.name]), B.v)}</select></label><label class="srow">Seite <input type="number" data-pg min="1" value="${(B.pg || 0) + 1}"></label>` : '');
    const d = dialog(k == null ? 'Knopf auf das Blatt setzen' : 'Knopf ändern', `<label class="srow">Aufschrift <input data-n maxlength="24" placeholder="frei lassen: nur Symbol" value="${esc(B.n || '')}"></label><label class="srow">Aktion <select data-act>${opt(BTN.map(([a, t]) => [a, t]), B.a)}</select></label><div class="bt-v">${field(B.a)}</div>`, () => {
      const a = d.querySelector('[data-act]').value, x = d.querySelector('[data-v]'), N = { a, ...(B.b ? { b: B.b } : {}), ...(B.k ? { k: B.k } : {}) }, n = d.querySelector('[data-n]').value.trim(); if (n) N.n = n; if (/^(tone|say|url|track|mark|piece)$/.test(a)) { if (!x || !x.value.trim()) return false; N.v = x.value.trim(); if (a === 'url' && !/^https?:\/\//i.test(N.v)) N.v = 'https://' + N.v; if (a === 'piece') N.pg = Math.max(0, +d.querySelector('[data-pg]').value - 1 || 0); }
      if (k == null) place(N, null); else { const l = btns().slice(); l[k] = N; V.saveView({ btns: l }); V.placePins(); }
    });
    if (k == null) d.querySelector('[data-ok]').textContent = 'Weiter: Stelle antippen'; d.querySelector('[data-act]').onchange = (e) => { d.querySelector('.bt-v').innerHTML = field(e.target.value); };
  }
  // ---------- printing, PDF ----------
  async function picture(P, w, ann) { const h = Math.round(w / P.ratio), cv = document.createElement('canvas'); await V.paint(cv, P.S, P.rot, P.c, w, h); if (ann) { await V.clipsReady(P.src); const an = document.createElement('canvas'); an.width = w; an.height = h; V.printing = true; V.drawAnn({ ...P, an }); V.printing = false; cv.getContext('2d').drawImage(an, 0, 0); } return cv; }
  function send() {
    const has = Object.keys(V.ann).some((p) => p !== 'x' && (V.ann[p] || []).length), n = V.pages.length;
    const d = dialog('Drucken und PDF', `<label class="sw"><input type="checkbox" data-ann${has ? ' checked' : ' disabled'}> <span>Mit Eingezeichnetem${has ? '' : ' (hier ist nichts eingezeichnet)'}</span></label><label class="srow">Seiten <input data-pg value="1-${n}" aria-label="Seiten"></label><p class="muted small" data-p>Ausgeblendete Ebenen kommen nicht mit.</p><div class="row-inline wrap"><button class="btn" data-go="print">Drucken</button><button class="btn" data-go="dev">${ico('download')} PDF auf das Gerät</button><button class="btn primary" data-go="lib">${ico('folder')} PDF in die Dateien</button></div>`, () => {}), pg = d.querySelector('[data-pg]'); d.querySelector('[data-ok]').remove(); let busy = false;
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-go]'); if (!b || busy) return; const L = ranges(pg.value, n), say = d.querySelector('[data-p]'); if (!L) { say.textContent = `Bitte Seiten zwischen 1 und ${n} angeben, z. B. 1-3, 5.`; return; } busy = true; const rec = V.rec, out = [];
      try {
        for (const [k, i] of L.entries()) { say.textContent = `Seite ${k + 1} von ${L.length} …`; const c = await picture(V.pages[i], 1700, d.querySelector('[data-ann]').checked); out.push({ w: c.width, h: c.height, blob: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)) }); if (!d.isConnected || V.rec !== rec) return; }
        await sing.out(out, b.dataset.go, rec); d.remove();
      } catch (x) { say.textContent = x.message; busy = false; }
    });
  }
  // some pages as a piece of their own, e.g. one song of a songbook
  function excerpt() {
    const n = V.pages.length, M = V.view.marks || [], here = (V.cur || 0) + 1, near = M.find((m) => V.pages[V.cur || 0].src === m.p), after = near && M.map((m) => m.p).filter((p) => p > near.p).sort((a, b) => a - b)[0];
    dialog('Seiten als eigenes Stück', `<label class="srow">Name <input data-n maxlength="120" value="${esc(near ? near.n : `${V.rec.name} – S. ${here}`)}"></label><label class="srow">Seiten <input data-pg value="${here}${after && after > near.p + 1 ? '-' + Math.min(n, after) : ''}" aria-label="Seiten"></label><p class="muted small">Zum Beispiel ein Lied aus einem Liederbuch: 1, 3, 5-7. Das Buch selbst bleibt, wie es ist.</p><label class="sw"><input type="checkbox" data-ann checked> <span>Eingezeichnetes mitnehmen</span></label><label class="sw"><input type="checkbox" data-op checked> <span>Gleich öffnen</span></label>`, async (d) => {
      const L = ranges(d.querySelector('[data-pg]').value, n), nm = d.querySelector('[data-n]').value.trim(); if (!L || !nm) { toast(nm ? `Bitte Seiten zwischen 1 und ${n} angeben.` : 'Bitte einen Namen eingeben.'); return false; }
      const pages = L.map((i) => { const P = V.pages[i], c = { p: P.src }; if (P.rot) c.r = P.rot; if (P.c.join() !== '0,0,1,1') c.c = P.c.slice(); return c; }), ann = {}; if (d.querySelector('[data-ann]').checked) for (const x of pages) if (V.ann[x.p]) ann[x.p] = V.ann[x.p]; V.flush(); await sing.copy({ name: nm, pages, ann: JSON.parse(JSON.stringify(ann)), open: d.querySelector('[data-op]').checked });
    });
  }
  // the table of contents of a PDF as places
  async function toc() {
    const pdf = V.pdf; if (!pdf) return 0; const O = await pdf.getOutline().catch(() => null), out = []; if (!O) return 0;
    const walk = async (l, deep) => { for (const x of l) { if (out.length > 400) return; try { const to = typeof x.dest === 'string' ? await pdf.getDestination(x.dest) : x.dest; if (to && to[0] != null) out.push({ n: String(x.title).trim().slice(0, 60) || '–', p: typeof to[0] === 'number' ? to[0] : await pdf.getPageIndex(to[0]), y: 0 }); } catch (e) { /* broken entry */ } if (x.items && x.items.length && deep < 2) await walk(x.items, deep + 1); } };
    await walk(O, 0); if (!out.length || V.pdf !== pdf) return 0; const M = V.view.marks || [], neu = out.filter((x) => !M.some((m) => m.n === x.n && m.p === x.p)); V.saveView({ marks: [...M, ...neu] }); return neu.length;
  }
  // ---------- another piece ----------
  async function find() {
    const L = (await sing.recs()).slice().sort((a, b) => (b.opened || 0) - (a.opened || 0)), d = dialog('Stück öffnen', `<input type="search" placeholder="Titel, Komponist …" aria-label="Suchen"><div class="fd-l">${L.map((r) => `<button data-id="${esc(r.id)}" data-t="${esc((r.name + ' ' + sing.line(r).join(' ')).toLowerCase())}"><b>${esc(r.name)}</b><small>${esc(sing.line(r).join(' · '))}</small></button>`).join('') || '<p class="muted">Noch keine Stücke in den Dateien.</p>'}</div>`, () => {}); d.querySelector('[data-ok]').remove();
    d.querySelector('[type=search]').oninput = (e) => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); d.querySelectorAll('.fd-l button').forEach((x) => x.classList.toggle('hidden', !w.every((k) => x.dataset.t.includes(k)))); };
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { d.remove(); V.setOver(false); sing.open(b.dataset.id); } });
  }
  // ---------- taps ----------
  V.noPress = settings.penPress === false;
  function tapDialog() {
    const T = { two: 'draw', ...(settings.taps || {}) }, A = [['', 'nichts Besonderes'], ...sing.actions()];
    dialog('Tippen, Stift und Schnellwahl', `<p class="muted small">Am Rand tippen blättert, in der Mitte erscheint die Übersicht. Hier legst du fest, was der Stift, die Ecken und mehrere Finger tun.</p><label class="sw"><input type="checkbox" data-pen${settings.penEdit === false ? '' : ' checked'}> <span>Der Stift öffnet die Werkzeuge zum Einzeichnen</span></label><label class="sw"><input type="checkbox" data-press${settings.penPress === false ? '' : ' checked'}> <span>Fester drücken schreibt dicker (S Pen, Apple Pencil)</span></label><p class="muted small">Radieren: Stifttaste halten oder den Stift umdrehen. Beim Apple Pencil den Radierer mit dem Finger halten, solange du radierst.</p>${ZONES.map(([k, t]) => `<label class="srow">${t} <select data-z="${k}">${A.map(([a, n]) => `<option value="${a}"${(T[k] || '') === a ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}<label class="srow">Freier Knopf der Schnellwahl <select data-quick>${[...MORE_ACTIONS.filter((x) => x[0] !== 'perf'), ['link', 'Nächster Sprung']].map(([a, n]) => `<option value="${a}"${(settings.quick || 'night') === a ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`, (d) => { const o = {}; d.querySelectorAll('[data-z]').forEach((s) => { if (s.value || s.dataset.z === 'two') o[s.dataset.z] = s.value; }); settings.penEdit = d.querySelector('[data-pen]').checked; settings.penPress = d.querySelector('[data-press]').checked; V.noPress = !settings.penPress; settings.taps = o; settings.quick = d.querySelector('[data-quick]').value; save(); });
  }
  const zone = (u, v) => { if (!V.stage) return false; const k = v < 0.13 ? (u < 0.16 ? 'tl' : u > 0.84 ? 'tr' : '') : v > 0.87 && u < 0.16 ? 'bl' : '', a = k && (settings.taps || {})[k]; if (!a) return false; act(a); return true; };
  // ---------- next piece of the set list ----------
  const nx = el('dv-next hidden'); let nt = 0; nx.onclick = () => { nx.classList.add('hidden'); song(1); };
  const nextBar = () => { const n = sing.next(), last = V.pages.length && (V.paged ? V.pos + V.cols >= V.pages.length : (V.cur || 0) >= V.pages.length - 1); clearTimeout(nt); if (!n || !last) { nx.classList.add('hidden'); return; } nx.innerHTML = `<small>Danach</small><b>${esc(n)}</b>${ico('next')}`; nx.classList.remove('hidden'); if (!V.perf) nt = setTimeout(() => nx.classList.add('hidden'), 8000); };
  // ---------- actions ----------
  function doAct(a) {
    const marks = (d) => { const M = (V.view.marks || []).map((m) => ({ m, i: (V.pages.find((P) => P.src === m.p) || {}).i })).filter((x) => x.i != null).sort((x, y) => x.i - y.i || (x.m.y || 0) - (y.m.y || 0)); const c = V.cur || 0, t = d > 0 ? M.find((x) => x.i > c) : M.reverse().find((x) => x.i < c); if (t) { V.goSrc(t.m.p, t.m.x ?? 0.5, t.m.y || 0); toast(t.m.n, 1200); } else toast('Keine weitere Stelle.', 1200); };
    if (a === 'metro') { if (metro.running) hush(); else { metro.bpm = bpm(); metro.silent = !!V.view.mshow; metro.setBeats(beats()); metro.accents[0] = 2; metro.start(); } } else if (a === 'tones') { const l = tonesNow(); if (l.length) { ring(l.map((x) => x.midi).sort((x, y) => x - y), 0.6); say(l.map((x) => `${x.name}: ${nameOf(x.midi)}`).join('\n'), 5); } else toast('Noch keine Anfangstöne eingetragen.'); }
    else if (a === 'note') { const n = V.view.note; if (!card.classList.contains('hidden')) say(''); else if (n) say(n.t, 0); else if (V.perf) toast('Keine Notiz.', 1200); else noteDialog(); } else if (a === 'night') look(settings.paper === 'night' ? '' : 'night'); else if (a === 'first') V.goTo(0, 0, true); else if (a === 'last') V.goTo(V.pages.length - 1, 0, true);
    else if (a === 'markn') marks(1); else if (a === 'markp') marks(-1); else if (a === 'draw') V.setEdit(!V.edit); else if (a === 'klav') sing.mini(); else if (a === 'perf') { if (V.perf) V.setPerf(false); else V.action('perf'); } else return false;
    return true;
  }
  const api = {
    overview, layers, note: noteDialog, btns: btnMenu, send, find, files: () => { V.setStage(false); sing.files(); },
    use: (b) => {
      const pdf = !V.rec.sheet, kind = sing.kind(V.rec), sub = (L) => setTimeout(() => pop(b, L), 0);
      pop(b, ['Dieses Stück', ...(pdf ? [['music', 'Noten erkennen', '', () => V.action('omr')]] : [['mic', V.rec.words ? 'Tonhöhe, Akkorde' : 'Meine Stimme, Tonhöhe', '', () => setTimeout(() => V.extra.voice(b), 0)]]), ['note', 'Notiz …', '', noteDialog], ['pointer', 'Knöpfe auf dem Blatt …', '', () => setTimeout(() => btnMenu(b), 0)], ['download', 'Drucken und PDF …', '', send], ...(pdf ? [['copy', 'Seiten als eigenes Stück …', '', excerpt]] : []), '-',
        ...(sing.prev() ? [['prev', 'Zurück zu „' + esc(sing.prev().name) + '“', '', () => sing.prev().go()]] : []), ['search', 'Anderes Stück …', '', find], ['share', 'Zwei Tablets als Buch, Geräte verbinden …', '', () => sing.pair()], ['pin', 'Bluetooth-Pedal …', '', pedalDialog], ['play', 'Üben und Werkzeuge …', '', () => sub(['Damit weiterarbeiten', ...(kind === 'score' ? [['play', 'Üben ab hier', '', () => sing.use('score')], ['pen', 'Bearbeiten', '', () => sing.use('edit')], ['arr', 'Arrangieren', '', () => sing.use('arrange')]] : kind === 'text' ? [['pen', 'Text bearbeiten …', '', () => sing.text()]] : []), ['fork', 'Stimmgerät', '', () => sing.use('tune')], ['mic', 'Gesang: Tonhöhe prüfen', '', () => sing.use('voice')], ['target', 'Einsingen und Training', '', () => sing.use('trainer')]])],
        ['gear', 'Einrichten …', '', () => sub(['Einrichten', ['hand', 'Tippen, Stift und Schnellwahl …', '', tapDialog], ['plug', 'MIDI beim Öffnen senden …', '', midiDialog]])]]);
    },
    sets: (b) => sing.sets(b), penStay: () => settings.penEdit === false, edited: () => { quickHide(); },
    order: () => {}, toc, zone, over, pageNo, face, doAct, quickHide, say,
    fingers: (n) => { const T = settings.taps || {}, a = n === 2 ? T.two ?? 'draw' : T.three; if (a) act(a); },
    perfed: (on) => { root.classList.toggle('perf', on); quickHide(); nextBar(); }, turned: nextBar,
    opened: () => { const n = V.view.note; if ((V.view.midi || []).length) sing.midi(V.view.midi).catch(() => 0); say(n && n.show ? n.t : '', n ? n.s : 0); nextBar(); mark(); pageNo(V.cur || 0); V.toc = false; const p = V.pdf; if (p) p.getOutline().then((o) => { if (V.pdf === p) V.toc = !!(o && o.length); }).catch(() => {}); }, closing: () => { say(''); quickHide(); nx.classList.add('hidden'); },
  };
  return api;
}
