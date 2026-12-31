// Several devices side by side: one leads (opens pieces, turns pages), the others follow. Two tablets can stand like an open
// book. The devices talk to each other directly (WebRTC) in the same Wi-Fi or hotspot; there is no server in between:
// each device shows a QR code once and the other one scans it.
const KEY = 'cantoro-paar', CH = 16000;
const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** what the other device has to know of a session description, short enough for a QR code */
export function pack(sdp, kind) {
  const g = (re) => (re.exec(sdp) || [])[1] || '', hex = g(/a=fingerprint:sha-256 ([0-9A-F:]+)/i).split(':').map((h) => parseInt(h, 16));
  const C = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map((m) => [m[1], m[2]]).filter(([a]) => !/^(127\.|::1$|fe80)/i.test(a)), v4 = C.filter(([a]) => /^\d+(\.\d+){3}$/.test(a)), rest = C.filter((c) => !v4.includes(c));
  return [kind, g(/a=ice-ufrag:(\S+)/), g(/a=ice-pwd:(\S+)/), b64(hex), [...v4, ...rest].slice(0, v4.length > 1 ? 4 : 3).map((c) => c.join('*')).join('!')].join('~');
}
export function unpack(text) {
  const t = decodeURIComponent(String(text || '').trim()).replace(/^.*#paar=/, ''), [kind, u, p, f, c] = t.split('~'); if (!/^[ab]\d*$/.test(kind || '') || !u || !p || !f || c == null) return null;
  const fp = [...un64(f)].map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join(':'), cand = c.split('!').filter(Boolean).map((x) => x.split('*'));
  return { kind, sdp: ['v=0', 'o=- 4611 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...cand.map(([a, q], i) => `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${a} ${q} typ host generation 0`), `a=ice-ufrag:${u}`, `a=ice-pwd:${p}`, `a=fingerprint:sha-256 ${fp}`, `a=setup:${kind[0] === 'a' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n') };
}
const gathered = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') ok(); else { const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); } });

export function setupPaar({ V, store, dialog, toast, esc, ico, open, share, sets, receive }) {
  let role = '', peers = [], opt = { alle: true, buch: false, side: 'l', first: 'l', ...JSON.parse(localStorage.getItem(KEY) || '{}') }, D = null, cam = null, last = '', here = null, was = null, spread = 0, moving = false, lost = 0, opening = '', wanted = '';
  const save = () => localStorage.setItem(KEY, JSON.stringify(opt)), live = () => peers.filter((p) => p.ch && p.ch.readyState === 'open');
  const chip = document.createElement('button'); chip.className = 'pa-chip hidden'; chip.title = 'Verbundene Geräte'; V.root.appendChild(chip); chip.onclick = () => panel();
  const end = document.createElement('div'); end.className = 'pa-end hidden'; end.innerHTML = '<p>Diese Seite bleibt leer.</p>'; V.root.appendChild(end);
  const mark = () => { const n = live().length; chip.classList.toggle('hidden', !role || !n); chip.innerHTML = role === 'lead' ? `${ico('share')} ${n}` : ico('plug'); chip.classList.toggle('book', book()); if (!book()) end.classList.add('hidden'); };
  const tell = (m, to = live()) => { const s = JSON.stringify(m); for (const p of to) try { p.ch.send(s); } catch (e) { /* just gone */ } };

  // ---------- like an open book ----------
  // A spread is two pages side by side. first: the side page 1 stands on. The left device always shows the left page, the right one the right.
  const book = () => (role === 'lead' ? !!opt.buch && live().length > 0 : role === 'follow' && !!(here && here.b)), off = (f) => (f === 'r' ? 1 : 0);
  const pageOf = (k, side, f) => 2 * k - off(f) + (side === 'r' ? 1 : 0), spreadOf = (i, f) => Math.floor((i + off(f)) / 2);
  /** shows the page i of this device alone and whole; without such a page the sheet stays empty */
  function lay(i) {
    if (!was) was = { m: V.mode, f: V.fit, h: V.halves }; const alone = V.solo; V.solo = true; // never two pages on this one
    if (!alone || V.mode !== 'page' || V.fit !== 'page') { const m = localStorage.getItem('cantoro-dv-mode'); V.fit = 'page'; V.zoom = 1; V.setMode('page'); if (m == null) localStorage.removeItem('cantoro-dv-mode'); else localStorage.setItem('cantoro-dv-mode', m); }
    const none = i < 0 || i >= V.pages.length; end.classList.toggle('hidden', !none); if (!none && (V.cur !== i || V.half)) V.goTo(i, 0, true);
  }
  const back = () => { if (!was) return; const w = was; was = null; V.solo = false; V.fit = w.f; if (V.rec) V.setMode(w.m); else V.mode = w.m; };
  /** the leading device keeps to its own side, whatever moved the page */
  function align(k = spreadOf(V.cur || 0, opt.first)) { if (moving || !V.rec || !V.pages.length) return; moving = true; try { spread = k; lay(pageOf(k, opt.side, opt.first)); } finally { moving = false; } }
  function leaf(d) { const k = spread + d, last = spreadOf(V.pages.length - 1, opt.first); if (k < 0 || k > last) { V.atEnd(d); return; } align(k); send(); }
  const settle = () => { if (role !== 'lead') return; if (book()) align(); else { back(); end.classList.add('hidden'); } last = ''; send(); mark(); };

  // ---------- the leading device ----------
  const revOf = (r) => r && r.rv ? r.rv : (r && r.data ? r.data.byteLength : 0) + ':' + ((r && r.edited) || 0);
  function state() {
    const r = V.rec; if (only || !r || !V.pages.length) return null; const P = V.pages[V.cur || 0], y = V.paged ? 0 : Math.max(0, Math.min(1, (V.scroller.scrollTop + V.scroller.clientHeight * 0.25 - P.el.offsetTop) / P.h)), s = sets();
    return { t: 'at', id: r.id, n: r.name || '', rev: revOf(r), p: V.cur || 0, of: V.pages.length, y: +y.toFixed(2), h: V.paged && V.half ? 1 : 0, w: V.paged ? V.cols : 1, b: opt.buch ? 1 : 0, k: spread, sd: opt.side, f: opt.first, a: opt.alle || opt.buch ? 1 : 0, s: s ? `${s.name} · ${s.n} / ${s.of}` : '' };
  }
  let due = 0; const send = () => { if (role !== 'lead' || due) return; due = setTimeout(() => { due = 0; const s = state(), k = JSON.stringify(s); if (s && k !== last) { last = k; shown.add(s.id); tell(s); } }, 90); };
  const shown = new Set(); // a following device gets only what this one has shown since they are connected, never anything else of the library
  async function give(p, id) {
    if (!shown.has(id)) { tell({ t: 'none', id }, [p]); return; }
    const f = await share(id).catch(() => null); if (!f) { tell({ t: 'none', id }, [p]); return; } const { data, ...meta } = f, u = new Uint8Array(data); tell({ t: 'file', meta, size: u.length }, [p]);
    for (let i = 0; i < u.length; i += CH) { while (p.ch.readyState === 'open' && p.ch.bufferedAmount > 1e6) await new Promise((r) => setTimeout(r, 20)); if (p.ch.readyState !== 'open') return; p.ch.send(u.slice(i, i + CH)); }
  }
  // ---------- the following device ----------
  async function follow(s) {
    here = s; mark(); if (opening) return; const known = V.rec && (V.rec.id === s.id || V.rec.from === s.id) && (!String(s.id).startsWith('tab:') || V.rec.rev === s.rev);
    if (!known) {
      const all = await store.list(), r = all.find((x) => x.from === s.id && x.rev === s.rev) || (String(s.id).startsWith('tab:') ? null : all.find((x) => x.id === s.id) || all.find((x) => x.name === s.n && x.data.byteLength === +s.rev.split(':')[0]));
      if (!r) { if (wanted !== s.id + s.rev) { wanted = s.id + s.rev; toast(`„${s.n}“ wird übertragen …`, 2500); tell({ t: 'need', id: s.id }); } return; }
      wanted = ''; opening = s.id; try { r.dvPage = 0; const x = await store.full(r); if (!x) return; x.dvPage = 0; await open(x); if (V.rec) V.rec.from = s.id, V.rec.rev = s.rev; } finally { opening = ''; } if (here !== s) return follow(here);
    }
    place();
  }
  function place() {
    const s = here; if (!s || !V.rec || !V.pages.length) return;
    if (s.b) { lay(pageOf(s.k, s.sd === 'r' ? 'l' : 'r', s.f)); return; }
    back(); end.classList.add('hidden'); if (V.paged) { if (V.cur !== s.p || s.y) V.goTo(s.p, s.y && V.pages[s.p] && V.pages[s.p].h > V.scroller.clientHeight ? s.y : 0, true); } else V.goTo(s.p, s.y, true);
  }
  // turning pages here turns them everywhere
  V.remote = (d) => { if (role === 'lead' && book()) { leaf(d); return true; } if (role !== 'follow' || !live().length || !here || !here.a) return false; tell({ t: 'turn', d }); return true; };
  V.onMove = () => { if (moving) return; if (role === 'lead' && book() && V.cur !== pageOf(spread, opt.side, opt.first) && !(spreadOf(V.cur, opt.first) === spread && !end.classList.contains('hidden')) || book() && role === 'lead' && V.mode !== 'page') align(); send(); };

  // ---------- pieces from one device to the other, in both directions; no page is followed when the connection is only for that ----------
  let G = null, only = false; // G: what is to be sent
  function gift(g) { G = g; if (live().length) { hand(); return; } if (!window.RTCPeerConnection) { G = null; toast('Dieser Browser kann Geräte nicht verbinden. Nimm „Mit einer App teilen“.', 4000); return; } only = true; lead1(); }
  /** bytes in small pieces, without filling the memory; false: the connection is gone */
  async function flow(p, u, at = () => {}) { for (let k = 0; k < u.length; k += CH) { while (p.ch.readyState === 'open' && p.ch.bufferedAmount > 1e6) await new Promise((r) => setTimeout(r, 20)); if (p.ch.readyState !== 'open') return false; p.ch.send(u.slice(k, k + CH)); if (!(k % (CH * 16))) at(k / u.length); } return true; }
  /** a message of any length: one with many drawings is too long for a single one */
  async function big(p, m) { const u = new TextEncoder().encode(JSON.stringify(m)); tell({ t: 'big', size: u.length }, [p]); return flow(p, u); }
  /** the sender: offer, wait for the answer, then one piece after the other */
  async function hand() {
    const g = G; G = null; const d = sheet('gift', `${esc(g.title)} senden`, '<p class="pa-say" role="status">Warte auf „Übernehmen“ am anderen Gerät …</p><progress max="1" value="0"></progress>'), say = (t) => { d.querySelector('.pa-say').textContent = t; }, to = live(); let sent = 0, no = 0, lost0 = 0;
    await Promise.all(to.map(async (p) => {
      const a = await new Promise((ok) => { p.take = ok; big(p, g.head); }); p.take = null; if (!a) { lost0++; return; } if (!a.ok) { no++; return; } const skip = new Set(a.skip || []);
      for (let i = 0; i < g.n; i++) {
        if (skip.has(g.id(i))) continue; if (p.ch.readyState !== 'open' || !d.isConnected) { lost0++; return; } const x = await g.each(i); if (!x) continue; if (to.length === 1) { say(`${g.n > 1 ? `${i + 1} von ${g.n}: ` : ''}${x.meta.name}`); }
        const u = new Uint8Array(x.data); if (!(await big(p, { t: 'file', gift: 1, meta: x.meta, size: u.length })) || !(await flow(p, u, (f) => { if (to.length === 1) d.querySelector('progress').value = (i + f) / g.n; }))) { lost0++; return; }
      }
      const end = new Promise((ok) => { p.take = ok; }); tell({ t: 'gave' }, [p]); say('Wird drüben gespeichert …'); if (await end) sent++; else lost0++; p.take = null;
    }));
    if (D === d) shut(); toast(sent ? `Gesendet${to.length > 1 ? ` an ${sent} Geräte` : ''}.` : no ? 'Das andere Gerät hat abgelehnt.' : 'Die Verbindung ist abgebrochen. Es ist nicht alles angekommen.', 3500); if (only) { only = false; stop(); }
  }
  // the receiver: pieces are stored one by one, in the order they come
  const taking = new WeakMap();
  async function gifted(p, m) {
    if (m.t === 'gift') { const x = { q: Promise.resolve() }; taking.set(p, x); if (D) shut(); const T = await receive(m); x.T = T; tell({ t: 'take', ok: !!T, skip: T ? (m.ids || []).filter((id) => !T.want(id)) : [] }, [p]); if (T && D == null) { x.d = sheet('gift', 'Noten empfangen', '<p class="pa-say" role="status">Einen Moment …</p><progress></progress>'); x.n = m.n; x.k = 0; } }
    else if (m.t === 'gave') { const x = taking.get(p); if (!x || !x.T) return; await x.q; taking.delete(p); if (D && D === x.d) shut(); p.quiet = !here; tell({ t: 'got' }, [p]); x.T.done(); }
  }
  function store1(p, meta, data) { const x = taking.get(p); if (!x || !x.T) return; x.k++; if (x.d && x.d.isConnected) x.d.querySelector('.pa-say').textContent = `${x.n > 1 ? `${x.k} von ${x.n}: ` : ''}${meta.name}`; x.q = x.q.then(async () => x.T.put(meta, await data)).catch((e) => toast(`„${meta.name}“ ließ sich nicht speichern: ${e.message}`, 4000)); }

  // ---------- connection ----------
  function wire(p) {
    let inc = null; const ch = p.ch; ch.binaryType = 'arraybuffer';
    ch.onopen = () => { p.up = true; if (G) { hand(); mark(); return; } if (role === 'lead') { settle(); joined(); } else { shut(); toast('Verbunden.', 2000); } mark(); };
    ch.onclose = () => drop(p);
    ch.onmessage = async (e) => {
      let m = null; if (inc && inc.big && typeof e.data !== 'string') { inc.big.set(new Uint8Array(e.data), inc.got); inc.got += e.data.byteLength; if (inc.got < inc.size) return; const t = new TextDecoder().decode(inc.big); inc = null; m = JSON.parse(t); }
      if (!m && typeof e.data !== 'string') { if (!inc) return; inc.parts.push(e.data); inc.got += e.data.byteLength; if (inc.got < inc.size) return; if (inc.gift) { const g = inc; inc = null; store1(p, g.meta, new Blob(g.parts).arrayBuffer()); return; } const { meta } = inc, data = await new Blob(inc.parts).arrayBuffer(); inc = null; const own = String(meta.id).startsWith('tab:'), r = { ...meta, from: meta.id, id: own ? 'g' + Date.now().toString(36) : meta.id, data, added: Date.now(), opened: Date.now(), fav: false, folder: '' };
        if (own) for (const x of await store.list()) if (x.from === meta.id) { r.id = x.id; r.folder = x.folder; if (x.in) r.in = x.in; else delete r.in; } await store.put('scores', r); wanted = ''; if (here) follow(here); return; }
      if (!m) try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'big') { if (m.size > 0 && m.size < 2e8) inc = { big: new Uint8Array(m.size), size: m.size, got: 0 }; return; }
      if (m.t === 'gift' || m.t === 'gave') { gifted(p, m); return; } if (m.t === 'take' || m.t === 'got') { if (p.take) p.take(m); return; } if (m.t === 'file' && m.gift) { inc = { meta: m.meta, size: m.size, parts: [], got: 0, gift: 1 }; if (!m.size) { inc = null; store1(p, m.meta, new ArrayBuffer(0)); } return; }
      if (role === 'lead') { if (m.t === 'need') give(p, m.id); else if (m.t === 'turn' && (opt.alle || opt.buch)) { const d = m.d > 0 ? 1 : -1, i = (V.cur || 0) + d; if (opt.buch) leaf(d); else if (V.paged ? !V.step(d) : i < 0 || i >= V.pages.length) V.atEnd(d); else if (!V.paged) V.goTo(i); } else if (m.t === 'side') { opt.side = m.v === 'l' ? 'r' : 'l'; save(); settle(); if (D && D.dataset.k === 'panel') panel(); } } /* always a whole page, even if this device shows only a part of it */
      else if (m.t === 'at') follow(m); else if (m.t === 'file') { if (m.meta && wanted && wanted.startsWith(String(m.meta.id))) inc = { meta: m.meta, size: m.size, parts: [], got: 0 }; } /* only what was asked for */ else if (m.t === 'none') toast('Dieses Stück konnte nicht übertragen werden.', 3000); else if (m.t === 'bye') { p.bye = true; drop(p); }
    };
    p.pc.onconnectionstatechange = () => { const s = p.pc.connectionState; clearTimeout(lost); if (s === 'failed' || s === 'closed') drop(p); else if (s === 'disconnected') lost = setTimeout(() => { if (p.pc.connectionState !== 'connected') drop(p); }, 12000); };
  }
  function drop(p) { if (!peers.includes(p)) return; peers = peers.filter((x) => x !== p); if (p.take) p.take(null); { const x = taking.get(p); if (x) { taking.delete(p); if (D && D === x.d) shut(); if (x.T && x.k) x.q.then(() => x.T.done()); } } try { p.pc.close(); } catch (e) { /* closed */ } if (p.up && !p.quiet) toast(p.bye ? 'Das führende Gerät hat die Verbindung beendet.' : 'Verbindung zu einem Gerät beendet.', 3500); if (role === 'follow') stop(false); else if (p.up && !live().length && !D) stop(false); mark(); if (D && D.dataset.k === 'panel') panel(); }
  function stop(say = true) { if (say) tell({ t: 'bye' }); const l = peers; peers = []; shown.clear(); setTimeout(() => l.forEach((p) => { try { p.pc.close(); } catch (e) { /* closed */ } }), say ? 200 : 0); role = ''; here = null; wanted = ''; back(); end.classList.add('hidden'); mark(); }
  const peer = () => { const pc = new RTCPeerConnection({ iceServers: [] }), p = { pc, ch: null, up: false }; peers.push(p); return p; };

  // ---------- camera and codes ----------
  const shut = () => { if (cam) { cam.stop(); cam = null; } if (D) { const d = D; D = null; d.remove(); } };
  function sheet(kind, title, html) { shut(); D = dialog(title, html, () => { close(); return false; }); D.dataset.k = kind; D.classList.add('pa-dlg'); const d = D, ok = d.querySelector('[data-ok]'), x = d.querySelector('[data-x]'), close = () => { shut(); if (!live().length) { only = false; G = null; } if (role && !live().length) stop(false); else peers.filter((p) => !p.up).forEach((p) => { p.pc.close(); peers = peers.filter((q) => q !== p); }); }; ok.classList.add('hidden'); x.textContent = 'Schließen'; x.onclick = close; d.onclick = (e) => { if (e.target === d && kind === 'panel') close(); }; return d; }
  async function qr(box, text) { const Q = (await import('../vendor/qr/qrcode.js')).default, q = Q(0, 'L'); q.addData(text); q.make(); const n = q.getModuleCount(), k = 4; let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + k} ${y + k}h1v1h-1z`; box.innerHTML = `<svg viewBox="0 0 ${n + 2 * k} ${n + 2 * k}" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><path fill="#fff" d="M0 0h${n + 2 * k}v${n + 2 * k}H0z"/><path fill="#000" d="${d}"/></svg>`; }
  const typed = '<details class="pa-txt"><summary>Ohne Kamera</summary><p class="muted small">Den Code des anderen Geräts hier einfügen, zum Beispiel aus einer Nachricht.</p><textarea rows="3" aria-label="Code" spellcheck="false"></textarea></details>', copy = '<button class="mini" data-copy>Code kopieren</button>';
  const copies = (d, text) => { d.querySelector('[data-copy]').onclick = async () => { try { await navigator.clipboard.writeText(text); toast('Kopiert.', 1200); } catch (e) { prompt('Code:', text); } }; };
  /** looks through the camera until fn(text) is content */
  async function scan(d, fn) {
    const v = d.querySelector('video'), hint = d.querySelector('.pa-hint'), T = d.querySelector('textarea'); let on = true, st = null, busy = false; T.oninput = () => { if (T.value.trim().length > 40) take(T.value); };
    const take = async (t) => { if (busy || !on) return; busy = true; try { if (await fn(t)) { on = false; if (st) st.getTracks().forEach((x) => x.stop()); } else hint.textContent = 'Das ist ein anderer Code. Nimm den, den Cantoro auf dem anderen Gerät zeigt.'; } catch (e) { hint.textContent = 'Das hat nicht geklappt: ' + e.message; } busy = false; };
    cam = { stop: () => { on = false; if (st) st.getTracks().forEach((x) => x.stop()); } };
    try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); if (!on) { st.getTracks().forEach((x) => x.stop()); return; } v.srcObject = st; await v.play(); } catch (e) { v.classList.add('hidden'); hint.textContent = 'Die Kamera ist nicht verfügbar.'; const q = d.querySelector('details'); if (q) q.open = true; return; }
    let det = null; try { if (window.BarcodeDetector && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; }
    const js = det ? null : (await import('../vendor/qr/jsqr.js')).default, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    while (on) {
      await new Promise((r) => setTimeout(r, det ? 120 : 200)); if (!on || !v.videoWidth) continue; let t = '';
      try { if (det) { const l = await det.detect(v); t = l[0] ? l[0].rawValue : ''; } else { const k = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k; x.drawImage(v, 0, 0, c.width, c.height); const r = js(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); t = r ? r.data : ''; } } catch (e) { /* next picture */ }
      if (t) await take(t);
    }
  }
  // with the camera allowed the browser tells the real address in the Wi-Fi, which connects more reliably
  const address = async () => { try { const q = await navigator.permissions.query({ name: 'camera' }); if (q.state !== 'granted') return null; return await navigator.mediaDevices.getUserMedia({ video: true }); } catch (e) { return null; } };

  // ---------- windows ----------
  const mySide = (s) => `<label class="srow">Dieses Gerät liegt <select data-side><option value="l">links</option><option value="r"${s === 'r' ? ' selected' : ''}>rechts</option></select></label>`;
  function panel() {
    const n = live().length; if (!window.RTCPeerConnection) { toast('Dieser Browser kann Geräte nicht verbinden.', 3500); return; }
    if (role && n) {
      const lead = role === 'lead', d = sheet('panel', lead ? 'Dieses Gerät führt' : 'Dieses Gerät folgt', lead ? `<p>${n === 1 ? 'Ein Gerät folgt.' : n + ' Geräte folgen.'}</p><label class="srow sw"><span>Wie ein Buch: links die linke, rechts die rechte Seite</span><input type="checkbox" data-buch${opt.buch ? ' checked' : ''}></label>${opt.buch ? `${mySide(opt.side)}<label class="srow">Seite 1 steht <select data-first><option value="l">links</option><option value="r"${opt.first === 'r' ? ' selected' : ''}>rechts, wie im gedruckten Heft</option></select></label>` : ''}<label class="srow sw"><span>Alle dürfen blättern</span><input type="checkbox" data-alle${opt.alle ? ' checked' : ''}></label><div class="row-inline"><button class="btn" data-more>${ico('plus')} Weiteres Gerät</button><button class="btn danger" data-end>Verbindung beenden</button></div>` : `<p>${here && here.b ? 'Blättern geht auf beiden Geräten, immer um zwei Seiten.' : 'Stück und Seite kommen vom führenden Gerät.'}</p>${here && here.b ? mySide(here.sd === 'r' ? 'l' : 'r') : ''}<button class="btn danger" data-end>Nicht mehr folgen</button>`);
      d.onchange = (e) => { if (e.target.matches('[data-side]')) { if (!lead) { tell({ t: 'side', v: e.target.value }); return; } opt.side = e.target.value; } else if (e.target.matches('[data-first]')) opt.first = e.target.value; else if (e.target.matches('[data-buch]')) opt.buch = e.target.checked; else if (e.target.matches('[data-alle]')) opt.alle = e.target.checked; else return; save(); settle(); if (e.target.matches('[data-buch]')) panel(); };
      d.querySelector('[data-end]').onclick = () => { shut(); stop(); toast('Verbindung beendet.', 1800); }; const m = d.querySelector('[data-more]'); if (m) m.onclick = () => lead1(); return;
    }
    const d = sheet('panel', 'Geräte verbinden', `<h4>Zwei Tablets als Buch</h4><p>Links steht immer die linke Seite, rechts die rechte. Blättern auf einem blättert beide. Wo liegt dieses Tablet?</p><div class="pa-two pa-book"><button class="btn primary" data-l><span class="pa-leaf"><i class="on">1</i><i>2</i></span><b>Links</b><small>Hier öffnest du die Stücke</small></button><button class="btn" data-r><span class="pa-leaf"><i>1</i><i class="on">2</i></span><b>Rechts</b><small>Zeigt die Seite daneben</small></button></div><h4>Alle zeigen dieselbe Seite</h4><div class="pa-two"><button class="btn primary" data-lead>${ico('share')}<b>Führen</b><small>Dieses Gerät gibt die Seiten vor</small></button><button class="btn" data-fol>${ico('plug')}<b>Folgen</b><small>Dieses Gerät zeigt mit</small></button></div><p class="muted small">Alle Geräte müssen im selben WLAN oder Hotspot sein. Internet ist nicht nötig, und nichts geht über einen Server.</p>`);
    d.querySelector('[data-l]').onclick = () => { opt.buch = true; opt.side = 'l'; save(); lead1(); }; d.querySelector('[data-r]').onclick = () => follow1(); d.querySelector('[data-lead]').onclick = () => { opt.buch = false; save(); lead1(); }; d.querySelector('[data-fol]').onclick = () => follow1();
  }
  async function lead1() {
    role = 'lead'; const p = peer(), d = sheet('lead', says(), `<p><b>1.</b> ${only ? 'Öffne auf dem anderen Gerät Cantoro und dort in den Dateien <b>⋯ → Von einem Gerät empfangen</b>. Scanne damit diesen Code.' : `Öffne auf dem anderen Gerät „Geräte verbinden“, wähle „${opt.buch ? 'Rechts' : 'Folgen'}“ und scanne diesen Code.`}</p><div class="pa-qr"></div><div class="row-inline"><button class="btn primary" data-go>Weiter</button>${copy}</div>`), s = await address();
    try { p.ch = p.pc.createDataChannel('cantoro'); wire(p); await p.pc.setLocalDescription(await p.pc.createOffer()); await gathered(p.pc); } catch (e) { toast('Verbinden geht hier nicht: ' + e.message, 4000); shut(); return; } finally { if (s) s.getTracks().forEach((x) => x.stop()); }
    if (D !== d) return; const id = String(Math.floor(Math.random() * 9000) + 1000), text = `${location.origin}${location.pathname}#paar=${pack(p.pc.localDescription.sdp, 'a' + id)}`; await qr(d.querySelector('.pa-qr'), text); copies(d, text);
    d.querySelector('[data-go]').onclick = () => {
      const q = sheet2('lead', 'Antwort scannen', '<p><b>2.</b> Das andere Gerät zeigt jetzt auch einen Code. Halte die Kamera darauf.</p>'); scan(q, async (t) => { const a = unpack(t); if (!a || a.kind !== 'b' + id) return false; q.querySelector('.pa-hint').textContent = 'Verbindet …'; await p.pc.setRemoteDescription({ type: 'answer', sdp: a.sdp }); late(p, q); return true; });
    };
  }
  function sheet2(kind, title, text) { return sheet(kind, title, `${text}<video playsinline muted></video><p class="pa-hint muted small" role="status">Der Code wird von selbst erkannt.</p>${typed}`); }
  const late = (p, d) => setTimeout(() => { if (!p.up && D === d) d.querySelector('.pa-hint').innerHTML = 'Keine Verbindung. Sind beide Geräte im selben WLAN? Gäste-Netze trennen Geräte oft voneinander, dann hilft der Hotspot eines Handys.'; }, 12000);
  const says = () => (only ? 'Noten senden' : 'Dieses Gerät führt');
  const joined = () => { if (D) panel(); toast('Verbunden.', 1500); };
  function follow1(code = '', get = false) {
    if (role) stop(); role = 'follow'; if (code) { answer(code); return; } const d = sheet2('follow', get ? 'Noten empfangen' : 'Dieses Gerät folgt', get ? '<p><b>1.</b> Tippe auf dem anderen Gerät bei den Noten auf <b>Senden → An ein anderes Gerät</b>. Halte die Kamera auf den Code, der dort erscheint.</p>' : '<p><b>1.</b> Das führende Gerät (beim Buch das andere Tablet) zeigt einen Code. Halte die Kamera darauf.</p>'); scan(d, (t) => answer(t));
  }
  async function answer(t) {
    const o = unpack(t); if (!o || o.kind[0] !== 'a') return false; const s = await address(), p = peer(); p.pc.ondatachannel = (e) => { p.ch = e.channel; wire(p); if (p.ch.readyState === 'open') p.ch.onopen(); };
    try { await p.pc.setRemoteDescription({ type: 'offer', sdp: o.sdp }); await p.pc.setLocalDescription(await p.pc.createAnswer()); await gathered(p.pc); } finally { if (s) s.getTracks().forEach((x) => x.stop()); }
    const d = sheet('follow', 'Verbinden', `<p><b>2.</b> Tippe auf dem anderen Gerät auf „Weiter“ und scanne dort diesen Code.</p><div class="pa-qr"></div><div class="row-inline">${copy}</div><p class="muted small">Sobald beide verbunden sind, schließt sich das Fenster.</p>`), text = pack(p.pc.localDescription.sdp, 'b' + o.kind.slice(1)); await qr(d.querySelector('.pa-qr'), text); copies(d, text); return true;
  }
  addEventListener('pagehide', () => { if (role) tell({ t: 'bye' }); });
  return { panel, gift, get: () => follow1('', true), follow: follow1, on: () => !!role && live().length > 0, role: () => role };
}
