"""Prüft den Import der Handschriften ohne echte Sammlung: Seiten mit bekannter Lösung werden als MuNG und COCO gespeichert, mit hand.py
gelesen und Zeichen für Zeichen verglichen.   python test_hand.py [Seiten]"""
import collections, json, os, random, sys, tempfile, xml.etree.ElementTree as ET
import cv2, numpy as np
import hand, seiten as sz
from handseiten import Hand, KOEPFE, malen
from seiten import CH, X, bbox, bez, nums, tag

NAM = {'E050': 'gClef', 'E062': 'fClef', 'E05C': 'cClef', 'E260': 'accidentalFlat', 'E261': 'accidentalNatural', 'E262': 'accidentalSharp', 'E263': 'accidentalDoubleSharp', 'E4E3': 'restWhole', 'E4E4': 'restHalf', 'E4F4': 'restWhole', 'E4F5': 'restHalf', 'E4E5': 'restQuarter', 'E4E6': 'rest8th', 'E4E7': 'rest16th', 'E4E8': 'rest32nd',
       **{f'E52{i}': 'dynamicLetter' + c for i, c in enumerate('PMFRSZ')}, 'E08A': 'timeSigCommon', 'E08B': 'timeSigCutCommon', 'E4A0': 'articulationAccent', 'E4A1': 'articulationAccent', 'E4A2': 'articulationStaccato', 'E4A3': 'articulationStaccato', 'E4A4': 'articulationTenuto', 'E4A5': 'articulationTenuto', 'E4C0': 'fermataAbove', 'E4C1': 'fermataBelow', 'E043': 'repeatDot', 'E044': 'repeatDot',
       **{f'E08{i}': f'numeral{i}' for i in range(10)}, **{f'E24{i}': f'flag{n}{d}' for i, (n, d) in enumerate((n, d) for n in ('8th', '16th', '32nd', '64th') for d in ('Up', 'Down'))}}
def knoten(svg, q):
    """jedes gezeichnete Teil als Zeichen mit Form: [[Name, x, y, Form, Verbindungen]]"""
    root = ET.fromstring(svg); B = {p.get('id').split('-')[0]: bbox(p.get('d')) for p in root.iter() if tag(p) == 'path' and (p.get('id') or '').startswith('E')}; inner = [e for e in root.iter() if tag(e) == 'svg' and 'definition-scale' in e.get('class', '')][0]
    k = float(root.get('width')[:-2]) / nums(inner.get('viewBox'))[2] * q; O = []; S = 180 * k
    def form(name, P, th=None, voll=False):
        P = np.float32(P); r = int((th or 1) / 2 + 2); x0, y0 = (int(v) for v in np.floor(P.min(0)) - r); x1, y1 = (int(v) for v in np.ceil(P.max(0)) + r); m = np.zeros((y1 - y0 + 1, x1 - x0 + 1), np.uint8); I = [np.round((P - [x0, y0]) * 16).astype(np.int32)]
        cv2.fillPoly(m, I, 1, 8, 4) if voll else cv2.polylines(m, I, False, 1, max(1, round(th)), 8, 4); ys, xs = np.where(m); a, b, c, d = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; O.append([name, x0 + a, y0 + c, m[c:d, a:b], []]); return len(O) - 1
    def lauf(e, ox, oy, c0, C):
        c = (e.get('class') or '').split(' ')[0]; C = dict(C)
        if tag(e) == 'g' and 'translate' in (e.get('transform') or ''): m = nums(e.get('transform')); ox += m[0]; oy += m[1]
        if c in ('text', 'verse', 'syl', 'pgHead', 'mNum', 'tempo', 'dir', 'harm', 'label', 'labelAbbr', 'trill', 'mordent', 'ornam', 'reh', 'fing', 'grpSym'): return
        for n in ('chord', 'note', 'rest', 'mRest', 'beam', 'tuplet'):
            if c == n: C[n] = dict(kopf=[], teil=[], hals=[], pol=[])
        if c in ('note', 'chord', 'keySig', 'meterSig') and c != 'chord': pass
        if c in ('keySig', 'meterSig'): C['gr'] = []
        if c in ('slur', 'tie'):
            for z in e.iter():
                n = nums(z.get('d')) if tag(z) == 'path' else []
                if len(n) >= 14: p = np.array(n[:14]).reshape(7, 2) + [ox, oy]; form(c, (bez(*p[:4]) + bez(*p[3:7])[::-1]) / 2 * k, .12 * S)
            return
        if c == 'hairpin':
            for z in e.iter():
                if tag(z) in ('polyline', 'polygon'): P = (np.array(nums(z.get('points'))).reshape(-1, 2) + [ox, oy]) * k; form('dynamicCrescendoHairpin' if P[1][0] < P[0][0] else 'dynamicDiminuendoHairpin', P, .12 * S) if len(P) == 3 else None
            return
        ps = [z for z in e if tag(z) == 'path'] if c == 'staff' else []
        if len(ps) == 5:
            j = []
            for z in ps: n = nums(z.get('d')); j.append(form('staffLine', [((n[0] + ox) * k, (n[1] + oy) * k), ((n[2] + ox) * k, (n[3] + oy) * k)], max(1, .08 * S)))
            n0, n4 = nums(ps[0].get('d')), nums(ps[4].get('d')); x0, x1, y0, y1 = ((n0[0] + ox) * k, (n0[2] + ox) * k, (n0[1] + oy) * k, (n4[1] + oy) * k); i = form('staff', [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], voll=True); O[i][4] += j
        for z in e:
            t = tag(z)
            if t in ('g', 'svg'): lauf(z, ox, oy, c or c0, C)
            elif t == 'use':
                m = nums(z.get('transform')); g = z.get(X)[1:].split('-')[0]; v = B.get(g, (0, 0, 0, 0)); f = m[2] * k; x, y = (ox + m[0]) * k, (oy + m[1]) * k; R = [(x + v[0] * f, y - v[3] * f), (x + v[1] * f, y - v[3] * f), (x + v[1] * f, y - v[2] * f), (x + v[0] * f, y - v[2] * f)]
                a = C.get('chord') or C.get('note')
                if c == 'notehead' and g in KOEPFE:
                    n = dict(voll='noteheadFull', hohl='noteheadHalf', ganz='noteheadWhole')[KOEPFE[g]]; i = form(n + ('Small' if m[2] < .66 and n != 'noteheadWhole' else ''), R, voll=True)
                    for w in ('chord', 'note', 'beam', 'tuplet'):
                        if w in C: C[w]['kopf'].append(i)
                elif g in NAM:
                    i = form(NAM[g], R, voll=True); r = C.get('rest') or C.get('mRest')
                    if 'flag' in NAM[g] and a: a['teil'].append(i)
                    elif NAM[g].startswith('rest') and r: r['kopf'].append(i)
                    elif 'gr' in C: C['gr'].append(i)
                elif c in ('tupletNum', 'num') or 'E88' in g:
                    if 'E880' <= g <= 'E889' and 'tuplet' in C: i = form('numeral' + g[-1], R, voll=True); C['tuplet']['teil'].append(i)
            elif t == 'path':
                n = nums(z.get('d'))
                if len(n) == 4:
                    P = [((ox + n[0]) * k, (oy + n[1]) * k), ((ox + n[2]) * k, (oy + n[3]) * k)]
                    if c == 'stem': i = form('stem', P, .12 * S); a = C.get('chord') or C.get('note'); a and a['hals'].append(i)
                    elif c == 'barLine' or (c == 'system' and n[0] == n[2]): form('barline', P, float(z.get('stroke-width') or 20) * k)
            elif t == 'polygon' and 'beam' in C: C['beam']['pol'].append(form('beam', (np.array(nums(z.get('points'))).reshape(-1, 2) + [ox, oy]) * k, voll=True))
            elif t == 'ellipse':
                r = float(z.get('rx')) * k; x, y = (ox + float(z.get('cx'))) * k, (oy + float(z.get('cy'))) * k; i = form('repeatDot' if c == 'barLine' else 'augmentationDot', [(x - r, y - r), (x + r, y - r), (x + r, y + r), (x - r, y + r)], voll=True)
                if c != 'barLine': a = C.get('chord') or C.get('note') or C.get('rest'); a and a.setdefault('dot', []).append(i)
        if c in ('note', 'chord', 'rest') and not (c == 'note' and 'chord' in C):
            a = C[c]
            for i in a['kopf']:
                O[i][4] += a['hals'] + a['teil']
                if a.get('dot'): O[i][4].append(min(a['dot'], key=lambda j: abs(O[j][2] - O[i][2])))
        if c == 'beam' and C[c]['pol']:
            for i in C[c]['kopf']:
                for h in O[i][4]:
                    if O[h][0] == 'stem': x = O[h][1] + O[h][3].shape[1] / 2; O[i][4] += [b for b in C[c]['pol'] if O[b][1] - .3 * S < x < O[b][1] + O[b][3].shape[1] + .3 * S]; break
        if c == 'tuplet' and C[c]['teil']:
            O.append(['tuple', O[C[c]['teil'][0]][1], O[C[c]['teil'][0]][2], O[C[c]['teil'][0]][3], list(C[c]['teil'])])
            for i in C[c]['kopf']: O[i][4].append(len(O) - 1)
        if c in ('keySig', 'meterSig') and C['gr']:
            T = [O[i] for i in C['gr']]; x0, y0 = min(t[1] for t in T), min(t[2] for t in T); x1, y1 = max(t[1] + t[3].shape[1] for t in T), max(t[2] + t[3].shape[0] for t in T); O.append(['keySignature' if c == 'keySig' else 'timeSignature', x0, y0, np.ones((y1 - y0, x1 - x0), np.uint8), list(C['gr'])])
    lauf(inner, 0, 0, '', {}); return O
def als_mung(O, f, alt=False):
    """alt: Schreibweise von MUSCIMA++ 1"""
    A = {'noteheadFull': 'notehead-full', 'stem': 'stem', 'flag8thUp': '8th_flag', 'flag8thDown': '8th_flag', 'augmentationDot': 'duration-dot', 'accidentalSharp': 'sharp', 'gClef': 'g-clef', 'staffLine': 'staff_line', 'keySignature': 'key_signature'}; ein = collections.defaultdict(list); t = 'CropObject' if alt else 'Node'
    for i, o in enumerate(O): [ein[j].append(i) for j in o[4]]
    def rle(m): v = m.ravel(); s = np.flatnonzero(np.diff(v)) + 1; s = np.concatenate([[0], s, [v.size]]); return ' '.join(f'{v[a]}:{b - a}' for a, b in zip(s[:-1], s[1:]))
    with open(f, 'w') as d: d.write("<?xml version='1.0' encoding='utf-8'?>\n<Nodes dataset=\"probe\" document=\"probe\">\n" + ''.join(f"<{t}><Id>{i}</Id><ClassName>{A.get(n, n) if alt else n}</ClassName><Top>{y}</Top><Left>{x}</Left><Width>{m.shape[1]}</Width><Height>{m.shape[0]}</Height>{'<Outlinks>' + ' '.join(map(str, a)) + '</Outlinks>' if a else ''}{'<Inlinks>' + ' '.join(map(str, ein[i])) + '</Inlinks>' if ein[i] else ''}<Mask>{rle(m)}</Mask></{t}>\n" for i, (n, x, y, m, a) in enumerate(O)) + '</Nodes>')
def als_coco(O, f, bild):
    K = sorted({o[0] for o in O if o[0] != 'staffLine'}); json.dump(dict(images=[dict(id=1, file_name=bild)], categories=[dict(id=i, name=n) for i, n in enumerate(K)], annotations=[dict(id=i, image_id=1, category_id=K.index(n), bbox=[int(x), int(y), int(m.shape[1]), int(m.shape[0])]) for i, (n, x, y, m, _) in enumerate(O) if n in K]), open(f, 'w'))
def vergleichen(soll, ist, S, z):
    for k in range(61):
        if k in (41, 42, 43, 44, 59, 60): continue
        a = [p for p in soll if p[0] == k]; b = [p for p in ist if p[0] == k]; z[k][0] += len(a); z[k][1] += len(b)
        for p in a:
            q = min(b, key=lambda q: abs(p[1] - q[1]) + abs(p[2] - q[2]), default=None)
            if q is not None and abs(p[1] - q[1]) < .6 * S and abs(p[2] - q[2]) < .6 * S: z[k][2] += 1; b.remove(q)
def main(n):
    t = sz.tk(); files = sz.stuecke(); frei = sorted(f for k, v in files.items() if k in ('bach', 'mozart', 'haydn', 'beethoven', 'schumann_robert', 'monteverdi') for f in v); Zs = {a: collections.defaultdict(lambda: [0, 0, 0]) for a in ('MuNG', 'COCO')}; nam = {v: k for k, v in CH.items()}; m = 0; i = 0; linien = dict(MuNG=[], COCO=[])
    with tempfile.TemporaryDirectory() as T:
        for w in (T + '/ein/MusiCorpus', T + '/ein/muscima'): os.makedirs(w)
        while m < n:
            i += 1; R = random.Random(i); nr = np.random.RandomState(i); t.resetOptions(); t.setOptions({**sz.opts(R, 'Leland'), 'adjustPageHeight': False, 'pageHeight': 2100, 'condense': 'none'})
            try: ok = t.loadFile(R.choice(frei))
            except Exception: continue
            if not ok: continue
            svg = t.renderToSVG(1); pts, lines, sp = sz.label(svg, t)
            if len(pts) < 60: continue
            S = 20; q = S / sp; H = Hand(R, nr, S, True); H.hals = 'druck'; im = malen(svg, q, S, H); O = knoten(svg, q); soll = [(a, x * q, y * q) for a, x, y in pts]
            if max(o[2] + o[3].shape[0] for o in O) > im.shape[0]: continue # Noten über den Rand hinaus
            m += 1
            d = f'{T}/ein/MusiCorpus/werk{m}_p01'; os.makedirs(d); cv2.imwrite(d + '/image.png', im); als_mung(O, d + '/transcription.mung'); als_coco(O, d + '/coco-object-detection.json', 'image.png')
            c = f'{T}/ein/muscima/cvc/ideal/w-{m:02d}/image'; os.makedirs(c); cv2.imwrite(c + '/p010.png', 255 - im); als_mung(O, f'{T}/ein/muscima/CVC-MUSCIMA_W-{m:02d}_N-10_D-ideal.xml', True)
            for art, zs in (('MuNG', hand.mung(d + '/transcription.mung')), ('COCO', hand.coco(d + '/coco-object-detection.json')[0][1])):
                u = hand.uebersetzen(zs, im); assert u, art; vergleichen(soll, [tuple(p) for p in u[0]], S, Zs[art]); a = [l for l in u[1] if l[0] == 41]
                for l in lines:
                    if l[0] in (41,): x, y = (l[1] + l[3]) / 2 * q, (l[2] + l[4]) / 2 * q; linien[art].append(min((abs(y - (v[2] + v[4]) / 2) for v in a if v[1] - 2 <= x <= v[3] + 2), default=99) / S)
        for art, z in Zs.items():
            g = [sum(v[i] for v in z.values()) for i in range(3)]; print(f'{art}: {g[2]} von {g[0]} Zeichen richtig ({100 * g[2] / g[0]:.1f} %), {g[1] - g[2]} zu viel · Notenlinien höchstens {max(linien[art]):.2f} Abstände daneben'); print('   ' + ' · '.join(f'{nam[k]} {v[2]}/{v[0]}' + (f'+{v[1] - v[2]}' if v[1] > v[2] else '') for k, v in sorted(z.items()) if v[0] or v[1]))
        z = hand.einlesen(T + '/arbeit', T + '/ein'); assert sum(z.values()) == 2 * n, z; assert z['neu', 'zum Prüfen'] and z['alt', 'zum Prüfen'] and os.listdir(T + '/arbeit/bau'), 'Aufteilung'
        assert not hand.einlesen(T + '/arbeit', T + '/ein')['alt', 'zum Lernen'], 'zweites Mal liest nichts neu'
    g = {a: sum(v[2] for v in z.values()) / sum(v[0] for v in z.values()) for a, z in Zs.items()}; assert g['MuNG'] > .97 and g['COCO'] > .93, g; print('hand: ok')
if __name__ == '__main__': main(int(sys.argv[1]) if len(sys.argv) > 1 else 8)
