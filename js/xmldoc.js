// Opening a piece reads its MusicXML in several places (harmony, expression, tempo, jumps, …). A long choir piece has
// millions of characters: it is parsed once and shared for a moment. Only for reading – who changes the document parses its own
let last = [], timer = null;
export function xmlDoc(xml) {
  const hit = last.find((x) => x.xml === xml); clearTimeout(timer); timer = setTimeout(() => { last = []; }, 8000);
  if (hit) return hit.doc;
  const doc = new DOMParser().parseFromString(xml, 'application/xml'); if (xml.length > 100000) { last.unshift({ xml, doc }); last.length = Math.min(last.length, 2); } return doc;
}
