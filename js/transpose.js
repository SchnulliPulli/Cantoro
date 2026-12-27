// Transpose a MusicXML document with correct enharmonic spelling (key-aware).
const STEPS = 'CDEFGAB';
const PCS = [0, 2, 4, 5, 7, 9, 11];
const mod = (a, n) => ((a % n) + n) % n;

function setAlter(parent, stepTag, alterTag, alter) {
  let el = parent.getElementsByTagName(alterTag)[0];
  if (alter) {
    if (!el) {
      el = parent.ownerDocument.createElement(alterTag);
      const st = parent.getElementsByTagName(stepTag)[0];
      st.parentNode.insertBefore(el, st.nextSibling);
    }
    el.textContent = String(alter);
  } else if (el) el.remove();
}

export function transposeXML(xml, semis) {
  semis = Math.round(semis || 0);
  if (!semis) return xml;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) return xml;
  const firstKey = doc.querySelector('key > fifths');
  const f0 = firstKey ? parseInt(firstKey.textContent, 10) || 0 : 0;
  let nf = mod(f0 + 7 * semis + 6, 12) - 6; // -6..5
  if (nf === -6 && semis > 0) nf = 6;
  const dF = nf - f0;
  // a fifth is four steps and seven semitones; whole octaves bring it to the wanted distance
  const dsteps = dF * 4 + 7 * Math.round((semis - dF * 7) / 12);

  const shiftPitch = (step, alter, octave) => {
    const idx = STEPS.indexOf(step);
    const di = octave * 7 + idx + dsteps;
    const midi = octave * 12 + PCS[idx] + alter + semis;
    const nIdx = mod(di, 7);
    const nOct = Math.floor(di / 7);
    const nAlter = midi - (nOct * 12 + PCS[nIdx]);
    return { step: STEPS[nIdx], alter: nAlter, octave: nOct };
  };

  for (const p of [...doc.getElementsByTagName('pitch')]) {
    const st = p.getElementsByTagName('step')[0];
    const oc = p.getElementsByTagName('octave')[0];
    if (!st || !oc) continue;
    const al = p.getElementsByTagName('alter')[0];
    const r = shiftPitch(st.textContent.trim(), al ? parseFloat(al.textContent) || 0 : 0, parseInt(oc.textContent, 10));
    st.textContent = r.step;
    oc.textContent = String(r.octave);
    setAlter(p, 'step', 'alter', r.alter);
    const note = p.parentNode;
    for (const acc of [...note.getElementsByTagName('accidental')]) acc.remove();
  }
  for (const tag of ['root', 'bass']) {
    for (const el of [...doc.getElementsByTagName(tag)]) {
      const st = el.getElementsByTagName(tag + '-step')[0];
      if (!st) continue;
      const al = el.getElementsByTagName(tag + '-alter')[0];
      const r = shiftPitch(st.textContent.trim(), al ? parseFloat(al.textContent) || 0 : 0, 4);
      st.textContent = r.step;
      setAlter(el, tag + '-step', tag + '-alter', r.alter);
    }
  }
  for (const fe of [...doc.querySelectorAll('key > fifths')]) {
    let v = (parseInt(fe.textContent, 10) || 0) + dF;
    if (v > 7) v -= 12;
    if (v < -7) v += 12;
    fe.textContent = String(v);
  }
  return new XMLSerializer().serializeToString(doc);
}

export function keyName(fifths, naming = 'de') {
  const de = ['Ces', 'Ges', 'Des', 'As', 'Es', 'B', 'F', 'C', 'G', 'D', 'A', 'E', 'H', 'Fis', 'Cis', 'Gis', 'Dis', 'Ais'];
  const en = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#'];
  return (naming === 'de' ? de : en)[fifths + 7];
}
