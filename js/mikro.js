// The microphone, for everything that listens. iPhone and iPad know kinds of sound sessions: "playback" (sounds even with the
// mute switch on) forbids recording – "AudioSession category is not compatible with audio capture". So the session is switched
// while the microphone is open, and back afterwards. While it is open the kind is "auto": iOS then takes the loudspeaker by itself
// ("play-and-record" set by hand can end up at the earpiece). Opening rebuilds the way of the sound inside iOS; an AudioContext
// from before may stay silent. So the sound output is made anew then (after(true), see fresh in js/audio.js).
const PLAIN = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
const S = () => (typeof navigator !== 'undefined' && navigator.audioSession) || null;
let open = 0, after = null;
const kind = (k) => { const s = S(); try { if (s && s.type !== k) s.type = k; } catch (e) { /* not on this system */ } };
/** the sound output starts: playback, unless somebody is listening. again(opened): called after every switch; the microphone is handed out when it is done */
export function soundSession(again) { if (again) after = again; kind(open ? 'auto' : 'playback'); }
export async function openMic(audio = PLAIN) {
  const M = navigator.mediaDevices; if (!M || !M.getUserMedia) throw new Error('Dieser Browser gibt das Mikrofon hier nicht frei.');
  open++; let done = false; const close = () => { if (done) return; done = true; if (--open === 0) { kind('playback'); if (after) after(false); } };
  try {
    kind('auto'); let st;
    try { st = await M.getUserMedia({ audio }); } catch (e) { if (!S() || !(e.name === 'InvalidStateError' || /session|category/i.test(e.message || ''))) throw e; kind('play-and-record'); st = await M.getUserMedia({ audio }); }
    const T = st.getAudioTracks(); let left = T.length; if (!left) close();
    for (const t of T) { let off = false; const end = () => { if (off) return; off = true; if (--left === 0) close(); }, stop = t.stop.bind(t); t.stop = () => { stop(); end(); }; t.addEventListener('ended', end); }
    if (after) try { await after(open === 1); /* somebody listens already: the way of the sound stays */ } catch (e) { console.warn('Ton neu starten:', e); } return st;
  } catch (e) { close(); throw e; }
}
