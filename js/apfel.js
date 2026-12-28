// Only on iPhone and iPad: what works differently there. Loaded by js/app.js.
//  1 A long press never becomes a "contextmenu" event: made here, the way Android does it.
//  2 The file picker greys out files whose kind the system does not know (.mscz, .capx …), and an input
//    that is not in the page can be thrown away before the answer comes.
//  3 As an installed app there is no download list: files go to the share sheet ("In Dateien sichern").
//  4 A frame cannot be printed by itself, the system always takes the whole page.
const HOLD = 520, FAR = 10, KNOWN = /^(image\/|audio\/\*|application\/(pdf|zip|json)$|audio\/midi$|\.(pdf|zip|json|txt|mp3|wav|m4a|aac|jpe?g|png|midi?|ogg|flac|webm)$)/i;
/** may the picker keep this list of kinds? Only when the system knows every one of them */
export const plainAccept = (a) => String(a || '').split(',').map((x) => x.trim()).filter(Boolean).every((x) => KNOWN.test(x));

function longPress() {
  let p = null, eat = false;
  const off = () => { if (p) clearTimeout(p.t); p = null; };
  document.addEventListener('touchstart', (e) => {
    off(); eat = false; if (e.touches.length !== 1 || !e.target.closest || e.target.closest('input, textarea, select, [contenteditable=true]')) return;
    const q = e.touches[0], T = e.target; p = { x: q.clientX, y: q.clientY };
    p.t = setTimeout(() => {
      const { x, y } = p; p = null; if (!T.isConnected) return;
      const ev = typeof PointerEvent === 'function' ? new PointerEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 2, pointerType: q.touchType === 'stylus' ? 'pen' : 'touch' }) : new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 });
      eat = !T.dispatchEvent(ev); // answered: lifting the finger is no tap any more
    }, HOLD);
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', (e) => { const q = e.touches[0]; if (p && (e.touches.length > 1 || Math.hypot(q.clientX - p.x, q.clientY - p.y) > FAR)) off(); }, { passive: true, capture: true });
  document.addEventListener('touchend', (e) => { off(); if (eat && !e.touches.length) { eat = false; if (e.cancelable) e.preventDefault(); } }, { passive: false, capture: true });
  document.addEventListener('touchcancel', () => { off(); eat = false; }, true);
}

function pickers() {
  const ready = (i) => { if (i.accept && !plainAccept(i.accept)) i.removeAttribute('accept'); }, P = HTMLInputElement.prototype, click = P.click;
  document.addEventListener('click', (e) => { const i = e.target; if (i instanceof HTMLInputElement && i.type === 'file') ready(i); }, true);
  P.click = function () {
    if (this.type === 'file') { ready(this); if (!this.isConnected) { this.style.display = 'none'; document.body.append(this); for (const n of ['change', 'cancel']) this.addEventListener(n, () => setTimeout(() => this.remove())); } }
    return click.call(this);
  };
}

/** hands finished files to the system; false = not possible here. H: { esc } */
export function sharer({ esc }) {
  let Q = [], t = 0;
  const show = (files) => {
    const d = document.createElement('div'), n = files.length, end = () => d.remove(); d.className = 'modal in-dlg';
    d.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-label="Datei sichern"><h3>${n > 1 ? `${n} Dateien sind fertig` : 'Die Datei ist fertig'}</h3><p>${files.slice(0, 4).map((f) => esc(f.name)).join('<br>')}${n > 4 ? '<br>…' : ''}</p><p class="muted small">Im nächsten Fenster „In Dateien sichern“ wählen oder an eine andere App senden.</p><div class="row-inline end"><button class="btn" data-x>Schließen</button><button class="btn primary" data-s>Sichern oder teilen</button></div></div>`;
    d.onclick = async (e) => { if (e.target === d || e.target.closest('[data-x]')) end(); else if (e.target.closest('[data-s]')) try { await navigator.share({ files }); end(); } catch (x) { if (x.name !== 'AbortError') console.warn('Teilen:', x); } };
    document.body.append(d); d.querySelector('[data-s]').focus({ preventScroll: true });
  };
  return (blob, name) => {
    const f = new File([blob], name, { type: blob.type || 'application/octet-stream' }); let ok = false; try { ok = !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { /* not this kind */ } if (!ok) return false;
    Q.push(f); clearTimeout(t); t = setTimeout(async () => { const l = Q; Q = []; try { await navigator.share({ files: l }); } catch (e) { if (e.name !== 'AbortError') show(l); } }, Q.length > 1 ? 700 : 150); // several at once: one window
    return true;
  };
}

/** prints what stands in the frame, as part of the page itself */
export function printFrame(f) {
  const box = document.createElement('div'), st = document.createElement('style'), end = () => { box.remove(); st.remove(); }; box.id = 'druck'; box.append(...[...f.contentDocument.body.childNodes].map((n) => document.importNode(n, true)));
  st.textContent = '@media screen { #druck { display: none; } } @media print { html, body { height: auto !important; overflow: visible !important; position: static !important; background: #fff !important; } body > :not(#druck) { display: none !important; } #druck > div { break-after: page; break-inside: avoid; } #druck > div:last-child { break-after: auto; } #druck img, #druck svg { display: block; margin: 0 auto; width: auto; height: auto; max-width: 100%; max-height: 98vh; } #druck svg { width: 100%; } }';
  document.head.append(st); document.body.append(box); addEventListener('afterprint', () => setTimeout(end, 1000), { once: true }); setTimeout(end, 120000);
  return Promise.all([...box.querySelectorAll('img')].map((i) => i.decode().catch(() => 0))).then(() => window.print());
}

export function setupApfel({ esc, installed, save }) { longPress(); pickers(); if (installed) save(sharer({ esc })); }
