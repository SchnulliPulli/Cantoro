// „Auch bei anderer App weiterlesen“ (Android): Chrome freezes a page that is out of sight, but not one that plays something. While
// pages are read, a tone runs that nobody can hear: 25 Hz, far below what a small speaker gives. It must not be pure silence,
// Chrome measures the level (a page below about -72 dB counts as silent). The media entry of Android shows how far it is.
export function lowTone(sec = 20, rate = 8000, hz = 25, amp = 40) { // whole waves: the loop has no click
  const n = sec * rate, v = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.sin((2 * Math.PI * hz * i) / rate) * amp), true);
  return v.buffer;
}
export const canWake = () => /Android/i.test(navigator.userAgent) && 'mediaSession' in navigator;
let el = null, on = false, last = '';
// must begin while the app is in front, right after a tap. false: the browser does not let it play
export async function wakeStart(title) {
  on = true; last = ''; if (!el) { el = new Audio(URL.createObjectURL(new Blob([lowTone()], { type: 'audio/wav' }))); el.loop = true; }
  wakeShow(title, 'Noten werden gelesen', 0); try { await el.play(); if (!on) el.pause(); return true; } catch (e) { console.warn('Weiterlesen im Hintergrund:', e); return !on; }
}
export function wakeShow(title, text, pc) {
  if (!on) return; const k = title + text + pc; if (k === last) return; last = k;
  try {
    const ms = navigator.mediaSession; ms.metadata = new MediaMetadata({ title: `${text} · ${pc} %`, artist: title || 'Cantoro', album: 'Cantoro', artwork: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }] });
    ms.playbackState = el && el.paused ? 'paused' : 'playing'; if (ms.setPositionState) ms.setPositionState({ duration: 100, position: Math.max(0, Math.min(100, pc)), playbackRate: 0.001 });
  } catch (e) { /* ignore */ }
}
// done: the entry stays and says so, until it is wiped away
export function wakeEnd(text, title) {
  if (!on) return; on = false; if (el) el.pause();
  try { const ms = navigator.mediaSession; ms.metadata = text ? new MediaMetadata({ title: text, artist: title || 'Cantoro', album: 'Cantoro', artwork: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }] }) : null; ms.playbackState = text ? 'paused' : 'none'; if (ms.setPositionState) ms.setPositionState(); } catch (e) { /* ignore */ }
}
export const waking = () => on;
// the player has the entry while it plays; afterwards it is shown again
export const wakeAgain = () => { last = ''; };
