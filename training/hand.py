"""Handschriften einlesen: Sammlungen mit eingezeichneter Lösung werden zu Trainingsseiten.

Gelesen werden zwei offene Formate, unabhängig von der Ordnung der Dateien:
  MuNG (.mung oder .xml mit <Node> oder <CropObject>): jedes Zeichen mit genauer Form und Verbindungen (MUSCIMA++, MusiCorpus)
  COCO (.json mit images, categories, annotations): jedes Zeichen als Rechteck (MusiCorpus). Welche Fahne zu welcher Note gehört, wird
  aus der Lage erschlossen.
Zu jeder Lösung gehört das Bild. Unbekannte Zeichennamen werden gezählt und in arbeit_hand/zeichen.txt aufgeschrieben, nie geraten.

  python hand.py            liest alles ein, was in „handschriften“ liegt
  python hand.py ansehen    zeichnet die Lösung in zwölf Seiten ein (arbeit_hand/ansehen), zum Kontrollieren"""
import collections, glob, hashlib, json, math, os, pickle, random, re, sys, xml.etree.ElementTree as ET
import cv2, numpy as np
from seiten import CH
from werkstatt import BILD, lesen

HIER = os.path.dirname(os.path.abspath(__file__)); ORT = os.path.join(HIER, 'handschriften')
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
# Namen aus MUSCIMA++ 1 (Bindestriche) und MuNG 2 (wie SMuFL), beide ohne Sonderzeichen und klein geschrieben
N = {}
def _n(k, *w): N.update({norm(x): k for x in w})
_n('voll', 'noteheadFull', 'noteheadBlack', 'notehead-full'); _n('hohl', 'noteheadHalf', 'notehead-empty'); _n('ganz', 'noteheadWhole'); _n('vorschlag', 'noteheadFullSmall', 'noteheadHalfSmall', 'noteheadBlackSmall', 'grace-notehead-full', 'grace-notehead-empty')
_n('hals', 'stem'); _n('balken', 'beam'); _n('f1', 'flag8thUp', 'flag8thDown', '8th_flag', 'flag8th'); _n('f2', 'flag16thUp', 'flag16thDown', '16th_flag', 'flag16th'); _n('f3', 'flag32ndUp', 'flag32ndDown', '32th_flag', '32nd_flag', 'flag32nd'); _n('f4', 'flag64thUp', 'flag64thDown', '64th_flag', '64th_and_higher_flag', 'flag64th')
_n('Rw', 'restWhole', 'whole_rest'); _n('Rh', 'restHalf', 'half_rest'); _n('Rq', 'restQuarter', 'quarter_rest'); _n('Re', 'rest8th', '8th_rest'); _n('Rs', 'rest16th', '16th_rest'); _n('Rt', 'rest32nd', 'rest64th', '32th_rest', '32nd_rest', '64th_rest', '64th_and_higher_rest')
_n('sharp', 'accidentalSharp', 'sharp'); _n('flat', 'accidentalFlat', 'flat'); _n('nat', 'accidentalNatural', 'natural'); _n('dsharp', 'accidentalDoubleSharp', 'double_sharp'); _n('G', 'gClef', 'g-clef'); _n('F', 'fClef', 'f-clef'); _n('C', 'cClef', 'c-clef')
for i in range(10): _n(f'd{i}', f'numeral{i}', f'timeSig{i}')
_n('tC', 'timeSigCommon', 'whole-time_mark'); _n('tcut', 'timeSigCutCommon', 'alla_breve'); _n('punkt', 'augmentationDot', 'duration-dot'); _n('stac', 'articulationStaccato', 'staccato-dot', 'articStaccatoAbove', 'articStaccatoBelow'); _n('ten', 'articulationTenuto', 'tenuto', 'articTenutoAbove', 'articTenutoBelow'); _n('acc', 'articulationAccent', 'accent', 'articAccentAbove', 'articAccentBelow', 'articulationMarcatoAbove', 'articulationMarcatoBelow')
_n('ferm', 'fermata', 'fermataAbove', 'fermataBelow'); _n('bogen', 'slur'); _n('halte', 'tie'); _n('auf', 'dynamicCrescendoHairpin', 'hairpin-cresc.', 'gradualDynamicCrescendoHairpin'); _n('ab', 'dynamicDiminuendoHairpin', 'hairpin-decr.', 'gradualDynamicDiminuendoHairpin'); _n('strich', 'barline', 'barlineSingle', 'barlineHeavy', 'thin_barline', 'thick_barline', 'dotted_barline', 'barlineDotted', 'barlineDashed'); _n('wpunkt', 'repeatDot', 'repeat-dot')
_n('linie', 'staffLine', 'staff_line'); _n('zeile', 'staff'); _n('vorz', 'keySignature', 'key_signature'); _n('taktart', 'timeSignature', 'time_signature'); _n('tole', 'tuple', 'tuplet')
# ohne Bedeutung für das Netz, aber bekannt
for x in 'legerLine ledger_line staffSpace staff_space measureSeparator measure_separator repeat staffGrouping staff_grouping brace bracket systemSeparator tupleBracket tupletBracket tuple_bracket/line otherText other_text lyricsText lyrics_text dynamicsText dynamics_text tempoText tempo_text instrumentName instrument_name characterOther characterDot letter_other otherDot unclassified ornament trill trill_wobble mordent arpeggio tremolo glissando volta ending multiMeasureRest repeat1Bar noteheadsSpecial breathMark'.split(): N.setdefault(norm(x), '')
STAERKE = {'dynamicpiano': 'p', 'dynamicforte': 'f', 'dynamicmezzo': 'm', 'dynamicsforzando': 's', 'dynamicrinforzando': 'r', 'dynamicniente': '', 'dynamicz': 'z'}
def staerke(n):
    """dynamicPP -> pp, dynamicLetterF -> f; andere Buchstaben zählen nur als Teil einer Lautstärke"""
    if n in STAERKE: return STAERKE[n]
    m = re.fullmatch(r'(?:dynamics?|letter|character)(?:letter|small|character)?([pmfrsz]{1,5})', n); return m[1] if m else None

class Z:
    """ein Zeichen: Art, Rechteck x0 y0 x1 y1, Form und Verbindungen"""
    __slots__ = ('id', 'k', 'x0', 'y0', 'x1', 'y1', 'm', 'aus', 'ein', 'name')
    def __init__(s, i, name, x, y, w, h, m=None, aus=()): s.id, s.name, s.k, s.x0, s.y0, s.x1, s.y1, s.m, s.aus, s.ein = i, name, N.get(norm(name)), x, y, x + w, y + h, m, list(aus), []
    cx = property(lambda s: (s.x0 + s.x1) / 2); cy = property(lambda s: (s.y0 + s.y1) / 2); w = property(lambda s: s.x1 - s.x0); h = property(lambda s: s.y1 - s.y0)
    def form(s):
        if isinstance(s.m, str): s.m = maske(s.m, s.w, s.h)
        return s.m
def maske(t, w, h):
    """MuNG: „0:12 1:5 …“ oder einzelne Punkte, zeilenweise"""
    t = t.strip()
    if not t or t == 'None' or w * h <= 0: return None
    try:
        if ':' in t: a = np.int64([q.split(':') for q in t.split()]); v = np.repeat(a[:, 0], a[:, 1]) if a[:, 1].min() >= 0 and a[:, 1].sum() == w * h else np.zeros(0)
        else: v = np.array(t.split(), np.int64)
        return (v.reshape(h, w) > 0).astype(np.uint8) if v.size == w * h else None
    except ValueError: return None

# ---- Dateien finden ----
def mung(f):
    """-> [Z] oder None, wenn es keine MuNG-Datei ist (MusicXML zum Beispiel)"""
    with open(f, 'rb') as d: kopf = d.read(4000)
    if b'<!ENTITY' in kopf or b'score-partwise' in kopf or b'score-timewise' in kopf: return None
    o = []; ganz = lambda e, n: int(float(e.findtext(n)))
    try:
        for _, e in ET.iterparse(f):
            if e.tag not in ('Node', 'CropObject'): continue
            o.append(Z(ganz(e, 'Id'), e.findtext('ClassName') or e.findtext('MLClassName') or '', ganz(e, 'Left'), ganz(e, 'Top'), ganz(e, 'Width'), ganz(e, 'Height'), e.findtext('Mask'), map(int, (e.findtext('Outlinks') or '').split()))); e.clear()
    except (ET.ParseError, TypeError, ValueError): return None
    I = {z.id: z for z in o}
    for z in o:
        z.aus = [i for i in z.aus if i in I]
        for i in z.aus: I[i].ein.append(z.id)
    return o or None
def polygon(s, x, y, w, h):
    """COCO-Umriss oder Lauflängen (spaltenweise) -> Form im Rechteck"""
    try:
        if isinstance(s, list) and s and isinstance(s[0], list): m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32(np.array(p).reshape(-1, 2) - [x, y]) for p in s], 1); return m if m.any() else None
        if isinstance(s, dict) and isinstance(s.get('counts'), list): H, W = s['size']; a = np.repeat(np.arange(len(s['counts'])) % 2, s['counts']).reshape(W, H).T; return a[y:y + h, x:x + w].astype(np.uint8)
    except (ValueError, TypeError, KeyError): pass
    return None
def coco(f):
    """-> [(Bildname, [Z])]"""
    try: j = json.load(open(f, encoding='utf-8'))
    except (ValueError, UnicodeDecodeError): return []
    if not isinstance(j, dict) or not isinstance(j.get('annotations'), list) or not isinstance(j.get('categories'), list): return []
    K = {c['id']: c['name'] for c in j['categories']}; B = {b.get('id'): b.get('file_name', '') for b in j.get('images', [])}; o = collections.defaultdict(list)
    for i, a in enumerate(j['annotations']):
        if a.get('category_id') not in K or len(a.get('bbox') or ()) != 4: continue
        x, y, w, h = (int(round(v)) for v in a['bbox'])
        if w > 0 and h > 0: o[a.get('image_id')].append(Z(i, K[a['category_id']], x, y, w, h, polygon(a.get('segmentation'), x, y, w, h)))
    return [(B.get(k, ''), v) for k, v in o.items()]
def bilder(W):
    """alle Bilder unter W: Name ohne Endung -> [Pfad]"""
    o = collections.defaultdict(list)
    for r, _, fs in os.walk(W):
        for f in fs:
            if BILD.search(f): o[os.path.splitext(f)[0].lower()].append(os.path.join(r, f))
    return o
def bild_zu(f, name, B):
    """das Bild zu einer Lösung: genannter Name, gleicher Name, CVC-MUSCIMA (W-01_N-10_D-ideal), sonst das einzige Bild im Ordner"""
    r = os.path.dirname(f); nah = lambda L: min(L, key=lambda p: (os.path.relpath(p, r).count('..'), len(p))) if L else None
    if name:
        p = os.path.normpath(os.path.join(r, name))
        if os.path.exists(p) and BILD.search(p): return p
        if (p := nah(B.get(os.path.splitext(os.path.basename(name))[0].lower()))): return p
    st = os.path.splitext(os.path.basename(f))[0].lower(); m = re.search(r'w-?(\d+)_n-?(\d+)', st)
    if m:
        W, S = int(m[1]), int(m[2]); L = [p for k in (f'p{S:03d}', f'p{S:02d}', f'cvc-muscima_w-{W:02d}_n-{S:02d}_d-ideal') for p in B.get(k, []) if (re.search(rf'w-0*{W}(?!\d)', p.lower()))]
        # mit Notenlinien: Ordner „image“ (CVC) oder ganze Seite; „gt“, „symbol“ und „NoStaff“ sind ohne
        L = [p for p in L if not re.search(r'[\\/](gt|symbol)[\\/]|no_?staff', p.lower())]; return nah([p for p in L if 'ideal' in p.lower()] or L)
    if st in B: return nah(B[st])
    D = [os.path.join(r, x) for x in sorted(os.listdir(r)) if BILD.search(x)]; E = [p for p in D if re.match(r'(image|bild|page|scan)\b', os.path.basename(p), re.I)] or D
    return E[0] if len(E) == 1 else None
def gruppe(rel):
    """alt oder neu: am Namen eines Ordners darüber zu erkennen, sonst nach der Sammlung"""
    t = rel.lower().replace('\\', '/').split('/')[:-1]
    for x in t:
        if re.match(r'alt\b|old\b|histor', x): return 'alt'
        if re.match(r'neu\b|new\b|modern', x): return 'neu'
    return 'neu' if re.search(r'muscima|cvc|jazz|w-?\d+_n-?\d+', rel.lower()) else 'alt'
def schreiber(rel):
    """Seiten eines Schreibers oder Werks gehören zusammen: entweder alle zum Lernen oder alle zum Prüfen"""
    r = rel.replace('\\', '/'); m = re.search(r'w-?(\d+)_n-?\d+', r.lower())
    if m: return 'cvc-' + str(int(m[1]))
    t = os.path.splitext(r)[0].split('/')
    if re.match(r'(transcription|coco.*|image|annotations?|mung)$', t[-1], re.I): t = t[:-1]
    return re.sub(r'[-_ .]*(p|pg|page|seite|s|f|fol)?[-_ .]*\d+[rv]?$', '', t[-1], flags=re.I).lower() or '/'.join(t[:-1]).lower() or t[-1].lower()

# ---- Lösung in die Sprache des Netzes übersetzen ----
def mitte_linie(z, n=24):
    """Verlauf eines flachen Zeichens (Bogen, Notenlinie): Mitte der Tinte je Spalte"""
    m = z.form()
    if m is None or not m.any(): return None
    x = np.where(m.any(0))[0]; y = (m * np.arange(z.h)[:, None]).sum(0)[x] / m.sum(0)[x]; q = np.linspace(x[0], x[-1], min(n, len(x))); return np.stack([z.x0 + q + .5, z.y0 + np.interp(q, x, y) + .5], 1)
def zeile_im_bild(g, z):
    """nur das Rechteck einer Zeile ist bekannt: die fünf Linien im Bild suchen. -> [5 Linienzüge]"""
    x0, x1, y0, y1 = max(0, z.x0), min(g.shape[1], z.x1), max(0, z.y0 - 3), min(g.shape[0], z.y1 + 3); a = 255. - g[y0:y1, x0:x1]; h, w = a.shape
    if h < 12 or w < 40: return None
    a = np.clip(a - cv2.blur(a, (1, max(3, h // 5) | 1)), 0, None); n = max(4, w // max(20, h // 2)); K = np.array_split(np.arange(w), n); P = np.stack([a[:, k].mean(1) for k in K]); hi = np.arange(h); best = None
    for s in np.arange(h * .13, h * .262, .25):
        for d in np.linspace(-1, 1, 25) * max(0, h - 4 * s): # Gefälle über die ganze Breite
            v = sum(np.stack([np.interp(hi + i * s + d * (j / (n - 1) - .5), hi, P[j], 0, 0) for j in range(n)]).sum(0) for i in range(5)) if n > 1 else 0
            t = int(np.argmax(v)); q = float(v[t])
            if best is None or q > best[0]: best = (q, s, d, t)
    _, s, d, t = best; T = np.array([t + d * (j / (n - 1) - .5) for j in range(n)]); u = np.arange(-.6 * s, .61 * s, .25) # dann jedes Stück einzeln nachführen
    V = np.stack([sum(np.interp(T[j] + u + i * s, hi, P[j], 0, 0) for i in range(5)) for j in range(n)]) - .02 * np.abs(u) * P.max(); V = np.stack([V[max(0, j - 1):j + 2].sum(0) for j in range(n)]); T = T + u[V.argmax(1)]
    xm = np.array([k.mean() for k in K]); xm[0], xm[-1] = 0, w - 1; return [np.stack([x0 + xm, y0 + T + i * s], 1) for i in range(5)]
class Zeile:
    def __init__(s, L): s.L = L; s.x0 = min(p[0, 0] for p in L); s.x1 = max(p[-1, 0] for p in L); x = (s.x0 + s.x1) / 2; s.S = (s.at(4, x) - s.at(0, x)) / 4
    def at(s, i, x): p = s.L[i]; return float(np.interp(x, p[:, 0], p[:, 1]))
def zeilen(zs, g, I):
    """fünf Linien je Zeile: aus den Linien selbst (Form), sonst aus dem Rechteck der Zeile und dem Bild"""
    L = [z for z in zs if z.k == 'linie']; o = []
    if len(L) >= 5:
        G = collections.defaultdict(list)
        for z in L: G[next((i for i in z.aus + z.ein if I[i].k == 'zeile'), None)].append(z)
        for frei in [G.pop(None, [])]: # nicht verbunden: von oben nach unten zu fünft, Nachbarn nebeneinander getrennt
            frei.sort(key=lambda z: z.cy)
            while frei:
                a = frei.pop(0); q = [a]
                for z in list(frei):
                    if len(q) < 5 and min(z.x1, a.x1) - max(z.x0, a.x0) > .5 * min(z.w, a.w): q.append(z); frei.remove(z)
                G[-a.id - 1] = q
        for q in G.values():
            if len(q) != 5: continue
            P = [mitte_linie(z, 40) for z in sorted(q, key=lambda z: z.cy)]
            if all(p is not None and len(p) > 1 for p in P): o.append(Zeile(P))
    if not o:
        for z in zs:
            if z.k == 'zeile' and (P := zeile_im_bild(g, z)): o.append(Zeile(P))
    return [z for z in o if z.S > 3]
def uebersetzen(zs, g):
    """[Z] und Bild (dunkel auf hell) -> Punkte, Linien, Linienabstand, Zeichen für den Baukasten"""
    I = {z.id: z for z in zs}; ST = zeilen(zs, g, I)
    if not ST: return None
    S = float(np.median([s.S for s in ST])); by = collections.defaultdict(list); pts = []; lin = []; bau = collections.defaultdict(list); verb = any(z.aus for z in zs)
    for z in zs: by[z.k].append(z)
    p = lambda k, x, y: pts.append((CH[k], float(x), float(y))); nb = lambda z, *k: [I[i] for i in z.aus + z.ein if I[i].k in k]
    zl = lambda x, y: min(ST, key=lambda s: abs(y - s.at(2, min(max(x, s.x0), s.x1))) + 4 * max(0, s.x0 - x, x - s.x1))
    def linie(k, P): lin.extend((CH[k], *map(float, P[i]), *map(float, P[i + 1])) for i in range(len(P) - 1))
    def nimm(name, z, x, y, ur): # Form für den Baukasten der künstlichen Seiten
        m = z.form()
        if m is not None and m.sum() > 8 and len(bau[name]) < 40: f = 20 / S; q = cv2.resize(m.astype(np.float32), None, fx=f, fy=f, interpolation=cv2.INTER_AREA if f < 1 else cv2.INTER_LINEAR); bau[name].append(((q * 255).astype(np.uint8), (x - z.x0) * f, (y - z.y0) * f, ur))
    for s in ST: linie('top', s.L[0]); linie('bot', s.L[4])
    # --- Noten: Kopf, Hals, Balken, Fahnen ---
    K = by['voll'] + by['hohl'] + by['ganz'] + by['vorschlag']; F = by['f1'] + by['f2'] + by['f3'] + by['f4']; stufe = dict(f1=1, f2=2, f3=3, f4=4); hals = {}
    for z in K:
        H = nb(z, 'hals') if verb else []
        if not H: H = [h for h in by['hals'] if z.x0 - .45 * S < h.cx < z.x1 + .45 * S and h.y0 - .7 * S < z.cy < h.y1 + .7 * S]
        hals[z.id] = H
    def balken_y(b, x):
        """Höhe des Balkens an der Stelle x; ohne Form entscheidet das Bild, ob er steigt oder fällt"""
        m = b.form(); i = int(np.clip(x - b.x0, 0, b.w - 1))
        if m is not None:
            y = np.where(m[:, max(0, i - 2):i + 3].any(1))[0]
            if len(y): return b.y0 + y.mean()
        a = 255. - g[max(0, b.y0):b.y1, max(0, b.x0):b.x1]; t = min(b.h, .5 * S) / 2
        if a.size == 0 or b.h < .8 * S: return b.cy
        v = max(1, int(b.w * .2)); q = a.shape[0] // 2; steigt = a[q:, :v].mean() + a[:q, -v:].mean() > a[:q, :v].mean() + a[q:, -v:].mean(); u = i / max(1, b.w - 1); return b.y0 + t + (b.h - 2 * t) * (1 - u if steigt else u)
    tole = {}
    for t in by['tole']: # Ziffer darin, sonst das Zeichen selbst ist die Ziffer
        d = [int(q.k[1]) for q in nb(t, *[f'd{i}' for i in range(10)])] or [int(q.k[1]) for i in range(10) for q in by[f'd{i}'] if t.x0 - 2 <= q.cx <= t.x1 + 2 and t.y0 - 2 <= q.cy <= t.y1 + 2]
        for n in nb(t, 'voll', 'hohl', 'ganz'): tole[n.id] = d[0] if len(d) == 1 else 0
    for z in K:
        x, y, H = z.cx, z.cy, hals[z.id]; rauf = [h for h in H if z.cy > h.cy]; runter = [h for h in H if z.cy <= h.cy]
        if z.k == 'vorschlag': p('grace', x, y); continue
        k = 'w'
        if z.k == 'hohl': k = 'h' if H else 'w'
        elif z.k == 'voll':
            n = 0
            if verb and (fl := nb(z, 'balken', 'f1', 'f2', 'f3', 'f4')): B = [b for b in fl if b.k == 'balken']; w = [stufe[f.k] for f in fl if f.k != 'balken']; n = max(len(B), max(w, default=0), len(w))
            elif H: # nur Rechtecke: zählen, was am freien Ende des Halses liegt
                for h in H:
                    e = h.y0 if z.cy > h.cy else h.y1; da = [b for b in by['balken'] if b.x0 - .5 * S < h.cx < b.x1 + .5 * S and abs(balken_y(b, h.cx) - e) < max(.8 * S, min(.62 * h.h, 3 * S))]; w = [stufe[f.k] for f in F if abs(f.x0 - h.cx) < .8 * S and f.y0 - S < e < f.y1 + S]
                    n = max(n, len(da), max(w, default=0), len(w))
            k = 'qest'[min(n, 3)]
        p(k, x, y)
        if rauf: p('up', x, y)
        if runter: p('down', x, y)
        if tole.get(z.id) in (3, 6): p('trip', x, y)
    # --- Punkte und Haltebögen stehen im Netz am Kopf ---
    ziel = [z for z in K if z.k != 'vorschlag'] + [z for k in ('Rw', 'Rh', 'Rq', 'Re', 'Rs', 'Rt') for z in by[k]]; hat = set()
    for d in by['punkt']:
        o = nb(d, 'voll', 'hohl', 'ganz', 'Rw', 'Rh', 'Rq', 'Re', 'Rs', 'Rt') if verb else []
        if not o: o = sorted((z for z in ziel if 0 < d.cx - z.cx < 3.2 * S and abs(d.cy - z.cy) < (.85 if z.k[0] != 'R' else 1.6) * S), key=lambda z: d.cx - z.cx + abs(d.cy - z.cy))[:1]
        for z in o:
            if z.id not in hat: hat.add(z.id); p('dot', z.cx, z.cy)
    def enden(z):
        P = mitte_linie(z)
        if P is not None: return P
        a = 255. - g[max(0, z.y0):z.y1, max(0, z.x0):z.x1]; q = a.shape[0] // 2; v = slice(int(z.w * .35), max(int(z.w * .65), int(z.w * .35) + 1)); oben = q and a[:q, v].mean() > a[q:, v].mean() # wo ist der Bauch?
        u = np.linspace(-1, 1, 13); y = (z.y0 + 1 + (z.h - 2) * u**2) if oben else (z.y1 - 1 - (z.h - 2) * u**2); return np.stack([z.x0 + (u + 1) / 2 * z.w, y], 1)
    for z in by['bogen'] + by['halte']:
        if z.w < .5 * S: continue
        P = enden(z); linie('slur', P); p('slL', *P[0]); p('slR', *P[-1])
        if z.k == 'halte':
            o = nb(z, 'voll', 'hohl', 'ganz') if verb else []; o = [q for q in o if q.cx < z.cx] or sorted((q for q in K if abs(q.x1 - P[0][0]) < 1.8 * S and abs(q.cy - P[0][1]) < 1.8 * S), key=lambda q: abs(q.cx - P[0][0]) + abs(q.cy - P[0][1]))[:1]
            for q in o[:1] if len(o) < 2 else [max(o, key=lambda q: q.cx)]: p('tie', q.cx, q.cy)
    for z in by['auf'] + by['ab']: a, b = (z.x0, z.x1) if z.k == 'auf' else (z.x1, z.x0); p('hA', a, z.cy); p('hO', b, z.cy); linie('hair', [(a, z.cy), (b, z.y0)]); linie('hair', [(a, z.cy), (b, z.y1)])
    # --- Pausen, Schlüssel, Vorzeichen, Ziffern ---
    for k in ('Rw', 'Rh', 'Rq', 'Re', 'Rs', 'Rt'):
        for z in by[k]: p(k, z.cx, z.cy); nimm(k, z, z.cx, z.cy, 'm')
    for z in by['G']: s = zl(z.cx, z.cy); y = s.at(3, z.cx); p('G', z.cx, y); nimm('G', z, z.cx, y, 'y')
    for z in by['F']: s = zl(z.cx, z.cy); y = s.at(1, z.cx); p('F', z.cx, y); nimm('F', z, z.cx, y, 'y')
    for z in by['C']: s = zl(z.cx, z.cy); y = min((s.at(i, z.cx) for i in range(5)), key=lambda v: abs(v - z.cy)); p('C', z.cx, y); nimm('C', z, z.cx, y, 'y')
    C = by['G'] + by['F'] + by['C']; dick = by['strich']
    for k in ('sharp', 'flat', 'nat', 'dsharp'):
        for z in by[k]:
            y = z.y1 - .52 * S if k == 'flat' else z.cy # der Bauch des b liegt auf der Tonhöhe
            vor = bool(nb(z, 'vorz')) or any(v.x0 - 2 <= z.cx <= v.x1 + 2 and v.y0 - 2 <= z.cy <= v.y1 + 2 for v in by['vorz'])
            if not vor and not by['vorz'] and k in ('sharp', 'flat') and not nb(z, 'voll', 'hohl', 'ganz', 'vorschlag'): # ohne Angabe: steht zwischen Schlüssel und erster Note
                s = zl(z.cx, z.cy); c = [q.cx for q in C if q.cx < z.cx and zl(q.cx, q.cy) is s]; vor = bool(c) and not any(max(c) < q.cx < z.cx + 2.2 * S and zl(q.cx, q.cy) is s for q in K)
            if vor and k in ('sharp', 'flat'): p('k' + k, z.cx, y)
            else: p(k, z.cx, y)
            nimm(k, z, z.cx, y, 'y')
    for i in range(1, 10):
        for z in by[f'd{i}']: # nur Taktarten; Fingersätze, Triolen und Generalbass bleiben ungelernt
            s = zl(z.cx, z.cy); da = nb(z, 'taktart') or any(v.x0 - 2 <= z.cx <= v.x1 + 2 and v.y0 - 2 <= z.cy <= v.y1 + 2 for v in by['taktart'])
            if da or (not by['taktart'] and not nb(z, 'tole') and s.at(0, z.cx) - .5 * S < z.y0 and z.y1 < s.at(4, z.cx) + .5 * S and z.h > 1.2 * S): p(f'd{i}', z.cx, z.cy); nimm(f'd{i}', z, z.cx, z.cy, 'm')
    for k in ('tC', 'tcut', 'stac', 'acc', 'ten', 'ferm'):
        for z in by[k]: p(k, z.cx, z.cy)
    for z in by[None]:
        t = staerke(norm(z.name))
        if t and (norm(z.name).startswith('dynamic') or any('dynamic' in norm(I[i].name) for i in z.ein)):
            for j, c in enumerate(t): p('d' + c, z.x0 + (j + .5) * z.w / len(t), z.cy)
    # --- Taktstriche; am linken Rand über mehrere Zeilen: Anfang der Akkolade ---
    for z in dick:
        m = z.form(); a = b = z.cx
        if m is not None and m.any(): q = max(1, z.h // 6); u, v = np.where(m[:q].any(0))[0], np.where(m[-q:].any(0))[0]; a = z.x0 + u.mean() if len(u) else a; b = z.x0 + v.mean() if len(v) else b
        s = zl(z.cx, z.cy); lin.append((CH['sys' if abs(z.cx - s.x0) < 1.2 * S and z.h > 5.5 * S else 'bar'], float(a), float(z.y0), float(b), float(z.y1)))
    W = sorted(by['wpunkt'], key=lambda z: z.cx); weg = set()
    for i, a in enumerate(W):
        for b in W[i + 1:]:
            if a.id in weg or b.id in weg or b.cx - a.cx > .8 * S or not .5 * S < abs(a.cy - b.cy) < 1.7 * S: continue
            x, y = (a.cx + b.cx) / 2, (a.cy + b.cy) / 2; t = min((q for q in dick if q.y0 - S < y < q.y1 + S), key=lambda q: abs(q.cx - x), default=None)
            if t is not None and abs(t.cx - x) < 3 * S: weg |= {a.id, b.id}; p('repS' if x > t.cx else 'repE', x, y)
    return np.float32(pts).reshape(-1, 3), np.float32(lin).reshape(-1, 5), S, {k: v for k, v in bau.items() if v}

def hell(g):
    """CVC-MUSCIMA zeigt weiße Tinte auf schwarzem Grund"""
    return 255 - g if np.median(g) < 90 and (g < 128).mean() > .6 else g
def passt(g, pts, lin, S):
    """liegt an den Stellen der gefüllten Köpfe wirklich Tinte? Sonst gehört das Bild nicht zur Lösung"""
    P = [p for p in pts if CH['q'] <= p[0] <= CH['t']][:200]; r = max(1, int(.25 * S)); R = int(3 * S); n = 0
    for _, x, y in P: x, y = int(x), int(y); a = g[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1]; b = g[max(0, y - R):y + R + 1, max(0, x - R):x + R + 1]; n += a.size > 0 and np.median(a) < np.percentile(b, 75) - 15
    return n >= .7 * len(P)
def einlesen(arbeit, ort=ORT, neu=False):
    """alles unter „handschriften“ -> arbeit/{alt,neu}, arbeit/pruef_{alt,neu}, arbeit/bau"""
    P = lambda *x: os.path.join(arbeit, *x)
    for d in ('alt', 'neu', 'pruef_alt', 'pruef_neu', 'bau'): os.makedirs(P(d), exist_ok=True)
    extra = os.path.join(ort, 'ordner.txt'); O = [ort] + ([z.strip() for z in open(extra, encoding='utf-8-sig') if z.strip()] if os.path.exists(extra) else []); auf = {}
    for W in O:
        B = bilder(W); vor = '' if W == ort else os.path.basename(W.rstrip('/\\')) + '/'
        for r, _, fs in os.walk(W):
            for f in sorted(fs):
                if not re.search(r'\.(mung|xml|json)$', f, re.I): continue
                q = os.path.join(r, f); rel = vor + os.path.relpath(q, W).replace('\\', '/')
                for name, zs in ([('', mung)] if not f.lower().endswith('.json') else [(n, z) for n, z in coco(q)]):
                    b = bild_zu(q, name, B)
                    if b: auf.setdefault(os.path.normcase(os.path.abspath(b)), []).append((0 if callable(zs) else 1, q, rel, zs, b, W, vor))
    unbekannt = collections.Counter(); arten = collections.Counter(); z = collections.Counter(); werk = collections.defaultdict(list); print(f'{len(auf)} Bilder mit Lösung gefunden.', flush=True)
    for L in auf.values(): L.sort(key=lambda a: a[0]); rel = L[0][2]; werk[gruppe(rel), schreiber(rel)].append(L)
    # Aufteilung je Bild, bleibt gemerkt: Seiten eines Schreibers gehören zusammen, etwa jeder achte wird nie gelernt
    merk = P('aufteilung.json'); T = json.load(open(merk, encoding='utf-8')) if os.path.exists(merk) else {}; hz = lambda x: int(hashlib.sha1(x.encode()).hexdigest()[:8], 16)
    for g in ('alt', 'neu'):
        W = {w: LL for (h, w), LL in werk.items() if h == g}; n = sum(map(len, W.values())); frisch = []; alt_n = sum(L[0][2] in T for LL in W.values() for L in LL)
        for w, LL in W.items():
            da = [T[L[0][2]] for L in LL if L[0][2] in T]; dick = n >= 6 and len(LL) > n / 2 # Name verrät den Schreiber nicht: seitenweise teilen
            if dick and not da: print(f'  {g}: „{w}“ lässt sich nicht nach Schreibern trennen, geteilt wird nach Seiten.')
            for L in LL: T.setdefault(L[0][2], hz(L[0][2]) % 8 == 0 if dick else sum(da) * 2 > len(da) if da else hz(w) % 8 == 0)
            if not da and not dick: frisch.append(w)
        if n > 1 and alt_n < n and not any(T[L[0][2]] for LL in W.values() for L in LL): # wenigstens einer je Gruppe
            for L in W[min(frisch, key=lambda w: (len(W[w]), hz(w)))] if len(W) > 1 and frisch else max(W.values(), key=len)[-1:]: T[L[0][2]] = True
    with open(merk, 'w', encoding='utf-8') as d: json.dump(T, d, ensure_ascii=False)
    xml = [] # Prüfseiten, zu denen es auch MusicXML gibt: die ganze App kann daran gemessen werden
    for (g, w), LL in werk.items():
        kasten = collections.defaultdict(list)
        for L in LL:
            test = T[L[0][2]]; name = hashlib.sha1(L[0][2].encode()).hexdigest()[:16]; aus = P(('pruef_' if test else '') + g, name + '.npz')
            if test: xml += [dict(bild=L[0][4], xml=x, gruppe=g) for x in glob.glob(os.path.join(glob.escape(os.path.dirname(L[0][1])), '*.musicxml'))[:1]]
            if os.path.exists(aus) and not neu: z[g, 'da'] += 1; continue
            im = cv2.imdecode(lesen(L[0][4]), 0) if len(lesen(L[0][4])) else None
            if im is None: z[g, 'Bild nicht lesbar'] += 1; continue
            im = hell(im); u = None
            for art, q, rel, zs, *_ in L: # erst MuNG, dann COCO
                zs = mung(q) if callable(zs) else zs
                if not zs or max(a.x1 for a in zs) > im.shape[1] + 40 or max(a.y1 for a in zs) > im.shape[0] + 40: continue # anderes Bild
                u = uebersetzen(zs, im)
                if u and len(u[0]) >= 20 and passt(im, *u[:3]): break
                u = None
            if not u: z[g, 'ohne brauchbare Lösung'] += 1; continue
            for a in zs:
                arten[a.name] += 1
                if a.k is None and staerke(norm(a.name)) is None: unbekannt[a.name] += 1
            pts, lin, S, bau = u; f = min(1, 14 / S)
            if f < 1: im = cv2.resize(im, None, fx=f, fy=f, interpolation=cv2.INTER_AREA); pts[:, 1:] *= f; lin[:, 1:] *= f; S *= f
            np.savez_compressed(aus + '.tmp.npz', img=im, pts=pts, lines=lin, s=S, hand=np.int8(g == 'alt')); os.replace(aus + '.tmp.npz', aus); z[g, 'zum Prüfen' if test else 'zum Lernen'] += 1
            if not test:
                for k, v in bau.items(): kasten[k] += v
        kasten = {k: random.Random(1).sample(v, min(60, len(v))) for k, v in kasten.items() if len(v) >= 2}
        if kasten:
            with open(P('bau', hashlib.sha1((g + w).encode()).hexdigest()[:16] + '.pkl'), 'wb') as d: pickle.dump(dict(gruppe=g, zeichen=kasten), d)
    if xml or neu: json.dump(xml, open(P('pruef.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    for (g, k), n in sorted(z.items()): print(f'  {g}: {n} Seiten {k}')
    if arten:
        with open(P('zeichen.txt'), 'w', encoding='utf-8') as d: d.write('Unbekannte Zeichennamen (werden nicht gelernt):\n' + '\n'.join(f'{n:7d}  {k}' for k, n in unbekannt.most_common()) + '\n\nAlle Zeichennamen:\n' + '\n'.join(f'{n:7d}  {k}' for k, n in arten.most_common()) + '\n')
        if unbekannt: print(f'  {len(unbekannt)} Zeichennamen sind unbekannt, die häufigsten: ' + ', '.join(k for k, _ in unbekannt.most_common(6)) + f'. Liste: {P("zeichen.txt")}')
    return z
def ansehen(arbeit, n=12):
    """zur Kontrolle: Lösung über dem Bild"""
    import seiten; nam = {v: k for k, v in CH.items()}; o = os.path.join(arbeit, 'ansehen'); os.makedirs(o, exist_ok=True); fs = [f for d in ('alt', 'neu', 'pruef_alt', 'pruef_neu') for f in glob.glob(os.path.join(arbeit, d, '*.npz'))]
    for i, f in enumerate(random.Random(1).sample(fs, min(n, len(fs)))):
        d = np.load(f); im = cv2.cvtColor(cv2.resize(d['img'], None, fx=2, fy=2), cv2.COLOR_GRAY2BGR)
        for l in d['lines']: cv2.line(im, tuple(int(v * 2) for v in l[1:3]), tuple(int(v * 2) for v in l[3:5]), {41: (255, 120, 0), 42: (255, 120, 0), 43: (0, 160, 0), 44: (0, 160, 0)}.get(int(l[0]), (200, 0, 200)), 1, cv2.LINE_AA)
        for a, x, y in d['pts']:
            k = nam[int(a)]; v = dict(up=-9, down=9, dot=5, trip=-14, tie=14).get(k, 0); cv2.circle(im, (int(x * 2), int(y * 2)), 3, (0, 0, 255), 1); cv2.putText(im, k, (int(x * 2) + 5, int(y * 2) + v), 0, .38, (0, 0, 255), 1, cv2.LINE_AA)
        cv2.imwrite(os.path.join(o, f'{i:02d}.png'), im)
    print(f'{min(n, len(fs))} Seiten liegen in {o}')
if __name__ == '__main__':
    A = os.path.join(HIER, 'arbeit_hand')
    if 'ansehen' in sys.argv: ansehen(A)
    else: einlesen(A, neu='neu' in sys.argv)
