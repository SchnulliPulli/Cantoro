// A small surprise: tap the Cantoro logo a few times in a row, then it pulses and sings "Can-to-ro".
const NEED = 5, PAUSE = 700; // taps, longest pause between two of them (ms)
//           time, tones, length, strength
const SONG = [[0, [55, 67], 0.26, 0.7], [0.24, [60, 72], 0.3, 0.75], [0.52, [48, 60, 64, 67, 76], 1.7, 0.85]], BELLS = [[0.52, 72], [0.64, 76], [0.76, 79], [0.88, 84], [1.12, 88]];

/** engine: the app's sound, busy(): something sounds or is being recorded, then the logo stays silent */
export function jingle(engine, busy = () => false) {
  let n = 0, last = 0, until = 0;
  document.addEventListener('click', async (e) => {
    const box = e.target.closest && e.target.closest('.brand, .menu-head'), logo = box && box.querySelector('.logo'); if (!logo) { n = 0; return; }
    const now = performance.now(); n = now - last < PAUSE ? n + 1 : 1; last = now;
    if (n < NEED || now < until) return; n = 0; until = now + 2600;
    logo.classList.remove('jingle'); void logo.getBoundingClientRect(); logo.classList.add('jingle'); setTimeout(() => logo.classList.remove('jingle'), 2500);
    if (busy()) return;
    try {
      await engine.init(); const t = engine.now + 0.06;
      for (const [at, tones, len, v] of SONG) for (const m of tones) engine.playNoteAs('ooh', m, v, t + at, len);
      for (const [at, m] of BELLS) engine.playNoteAs('vibes', m, 0.5, t + at, 0.9);
    } catch (err) { console.warn('Jingle:', err); }
  });
}
