// iPhone/iPad: the microphone only opens when the sound session allows it (js/mikro.js)
import assert from 'node:assert/strict';
let type = 'auto'; const log = [], ses = { get type() { return type; }, set type(v) { type = v; log.push(v); } };
const track = () => { const L = []; return { stop() {}, addEventListener: (n, f) => L.push(f), fire: () => L.forEach((f) => f()) }; };
let deny = false; const last = [];
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { audioSession: ses, mediaDevices: { getUserMedia: async () => { if (type === 'playback') throw Object.assign(new Error('AudioSession category is not compatible with audio capture.'), { name: 'InvalidStateError' }); if (deny) throw Object.assign(new Error('nein'), { name: 'NotAllowedError' }); const t = track(); last.push(t); return { getAudioTracks: () => [t], getTracks: () => [t] }; } } } });
const { openMic, soundSession } = await import('../js/mikro.js'); let woke = 0, done = false;
soundSession(async (opened) => { woke++; if (opened) { done = false; await new Promise((r) => setTimeout(r, 20)); done = true; } }); assert.equal(type, 'playback');
await assert.rejects(navigator.mediaDevices.getUserMedia({ audio: true }), /not compatible/); // the mistake as it was
const a = await openMic(); assert.equal(type, 'auto'); assert.ok(woke > 0); assert.ok(done, 'the microphone is handed out when the new sound output is ready');
soundSession(); assert.equal(type, 'auto', 'sound started while listening must not close the microphone');
const b = await openMic(); a.getTracks()[0].stop(); a.getTracks()[0].stop(); assert.equal(type, 'auto', 'the second one is still listening');
last[1].fire(); assert.equal(type, 'playback', 'back to playback afterwards');
deny = true; await assert.rejects(openMic(), /nein/); assert.equal(type, 'playback'); void b;
console.log('mikro ok');
