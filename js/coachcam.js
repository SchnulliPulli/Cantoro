// The camera of the coach: finds face and shoulders on the device itself (MediaPipe, loaded only when it is switched on). No picture is kept.
import { face, body, live } from './haltung.js';
const V = new URL('../vendor/vision/', import.meta.url).href; let made = null;
const load = () => made || (made = (async () => { const m = await import(V + 'vision.js'), files = { wasmLoaderPath: V + 'vision_wasm_internal.js', wasmBinaryPath: V + 'vision_wasm_internal.wasm' }, o = (n) => ({ baseOptions: { modelAssetPath: V + n, delegate: 'CPU' }, runningMode: 'VIDEO' }); const f = await m.FaceLandmarker.createFromOptions(files, { ...o('face_landmarker.task'), numFaces: 1 }), p = await m.PoseLandmarker.createFromOptions(files, { ...o('pose_landmarker_lite.task'), numPoses: 1 }); return { f, p }; })().catch((e) => { made = null; throw e; }));
const LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];

/** box: element for the picture. Returns { F: frames, neutral, stop() } */
export async function openCam(box) {
  const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }, audio: false }); let on = true, last = -1, nth = 0, b = null, raf = 0, pause = 80;
  const end = () => { on = false; cancelAnimationFrame(raf); clearTimeout(raf); s.getTracks().forEach((t) => t.stop()); box.innerHTML = ''; box.classList.add('hidden'); };
  try {
    box.innerHTML = '<video muted playsinline autoplay></video><canvas></canvas><div class="co-marks"></div>'; const v = box.querySelector('video'), c = box.querySelector('canvas'), M = box.querySelector('.co-marks'); v.srcObject = s; await v.play().catch(() => {}); const N = await load(); box.classList.remove('hidden');
    const cam = { F: [], neutral: null, now: null, stop: end, get on() { return on; } };
    const step = () => {
      if (!on) return; const t0 = performance.now(), w = v.videoWidth, h = v.videoHeight;
      if (w && v.currentTime !== last && !document.hidden) {
        last = v.currentTime; let P = null; try { const r = N.f.detectForVideo(v, t0); P = r.faceLandmarks[0] || null; if (nth++ % 3 === 0) { const q = N.p.detectForVideo(v, t0).landmarks[0]; b = q ? { ...body(q, w, h), P: q } : null; if (b && b.sh == null) b = null; } } catch (e) { console.warn(e); }
        const f = { t: t0 / 1000, f: P ? face(P, w, h) : null, b: b && { sh: b.sh, slope: b.slope } }; cam.now = f; cam.F.push(f); if (cam.F.length > 1500) cam.F.splice(0, 500); draw(c, w, h, P, b, live(f, cam.neutral)); const L = live(f, cam.neutral); const txt = L.map(([, t, ok]) => `<span class="${ok ? 'ok' : ''}">${ok ? '✓' : '•'} ${t}</span>`).join(''); if (M.innerHTML !== txt) M.innerHTML = txt;
        const ms = performance.now() - t0; pause = Math.max(40, Math.min(400, ms * 1.6)); // leaves the device time for the voice
      } raf = setTimeout(step, pause);
    }; step(); s.getVideoTracks()[0].addEventListener('ended', () => { on = false; }); return cam;
  } catch (e) { end(); throw e; }
}
function draw(c, w, h, P, b, L) {
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'), ok = (k) => { const x = L.find((y) => y[0] === k); return x && !x[2] ? '#ff9f43' : '#34c98a'; }; g.clearRect(0, 0, w, h); g.lineWidth = Math.max(2, w / 180); g.lineCap = g.lineJoin = 'round';
  const line = (I, close) => { g.beginPath(); I.forEach((i, k) => g[k ? 'lineTo' : 'moveTo'](P[i].x * w, P[i].y * h)); if (close) g.closePath(); g.stroke(); };
  if (P) { g.strokeStyle = ok('head'); line([10, 152]); g.strokeStyle = '#fff'; line(LIPS, true); line(IN, true); } if (b) { g.strokeStyle = ok('sh'); g.beginPath(); g.moveTo(b.P[11].x * w, b.P[11].y * h); g.lineTo(b.P[12].x * w, b.P[12].y * h); g.stroke(); }
}
