"""Berichtigte Takte aus der App (cantoro-paare-….zip) werden zu Trainingsbeispielen mit sicherer Lösung.

Das Netz kennt am Notenkopf den Wert, Punkt, Triole und Haltebogen. Genau das steht in jedem Paar: der Ausschnitt vom Blatt und die
richtigen Noten mit ihrer Stelle. Vorzeichen, Schlüssel und andere Zeichen im Ausschnitt übernimmt es nur, wo das Netz sicher ist."""
import glob, hashlib, json, os, sys, zipfile
import cv2, numpy as np
from daten import LI, NC, PI
import scans
from seiten import CH

HIER = os.path.dirname(os.path.abspath(__file__)); ORT = os.path.join(HIER, 'paare'); S0 = 20.
OBEN = dict(G=38, G8=31, G8a=45, F=26, C3=32, C4=30) # oberste Linie als Tonstufe, C4 = 28
WERT = {'w': 'w', 'h': 'h', 'q': 'q', 'e': 'e', 's': 's', 't': 't', 'x': 't'}; KOPF = [CH[k] for k in ('w', 'h', 'q', 'e', 's', 't')]; KLEIN = CH['grace']
PAUSE = [CH['R' + k] for k in 'whqest']; AMKOPF = [CH[k] for k in ('dot', 'up', 'down', 'trip', 'tie')]; EIGEN = set(KOPF + PAUSE + AMKOPF + [KLEIN])

def laden(ort=ORT):
    """alle Paare: {Kennung: (Angaben, Bild)}, die neueste Fassung eines Taktes gilt"""
    D = {}
    for z in sorted(glob.glob(os.path.join(ort, '**', '*.zip'), recursive=True)):
        try:
            with zipfile.ZipFile(z) as f:
                j = json.loads(f.read('paare.json'))
                if j.get('format') != 'cantoro-paare': continue
                for r in j['paare']:
                    if r['id'] in D and D[r['id']][0]['at'] >= r['at']: continue
                    g = cv2.imdecode(np.frombuffer(f.read(r['bild']), np.uint8), 0)
                    if g is not None and r['clef'] in OBEN: D[r['id']] = (r, g)
        except (zipfile.BadZipFile, KeyError, ValueError) as e: print('  nicht lesbar:', os.path.basename(z), str(e)[:80])
    if '--ohne-ki' in sys.argv: D = {k: v for k, v in D.items() if v[0].get('by') != 'ki'}
    return D
def pruef(k, r): return r.get('by') != 'ki' and int(hashlib.sha1(k.encode()).hexdigest()[:8], 16) % 8 == 0 # wird nie gelernt. Was eine KI gelesen hat, ist kein Maßstab

def gross(r, g):
    """auf einheitlichen Linienabstand bringen"""
    f = S0 / ((r['staff'][1] - r['staff'][0]) / 4); g = cv2.resize(g, None, fx=f, fy=f, interpolation=cv2.INTER_AREA if f < 1 else cv2.INTER_LINEAR); return g, f
def sehen(net, g, dev):
    """das Netz liest bei rund 11 Punkten Linienabstand; drei Größen gemittelt, zurück auf die halbe Größe von g"""
    h, w = g.shape; hw = (-(-w // 2), -(-h // 2)); Q = 0
    for f in (.55, .485, .615):
        k = scans.karten(net, scans.normal(cv2.resize(g, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)), dev); Q = Q + np.stack([cv2.resize(c, hw, interpolation=cv2.INTER_LINEAR) for c in k]) / 3
    return Q
def soll(r, f):
    """[(Klasse, x oder None, y oder None, Zusätze)] aus den richtigen Noten"""
    o = []; oben = r['staff'][0] * f
    for v in r['ev']:
        for i, e in enumerate(v):
            x = e['x'] * f if e.get('x') is not None else None; zu = [CH['dot']] * bool(e.get('dots')) + [CH['trip']] * (e.get('tup') is True) + [CH['tie']] * bool(e.get('tie'))
            von = max([q['x'] * f for q in v[:i] if q.get('x') is not None], default=r['bar'][0] * f); bis = min([q['x'] * f for q in v[i + 1:] if q.get('x') is not None], default=r['bar'][1] * f)
            if e.get('rest'): o.append(dict(k=CH['R' + WERT[e['d']]], x=x, y=None, zu=[z for z in zu if z != CH['tie']], von=von, bis=bis, allein=len(v) == 1))
            else:
                for _, s in e['n']: o.append(dict(k=KLEIN if e.get('gr') else CH[WERT[e['d']]], x=x, y=oben + (OBEN[r['clef']] - s) * S0 / 2, zu=[] if e.get('gr') else zu, von=von, bis=bis))
    return o
def gipfel(q, x0, x1, y0, y1):
    """stärkste Stelle in einem Feld der Karte (Seitenmaß): (x, y, Wert)"""
    a, b, c, d = (int(max(0, round(t / 2))) for t in (x0, x1, y0, y1)); z = q[c:d + 1, a:b + 1]
    if not z.size: return None
    j, i = np.unravel_index(z.argmax(), z.shape); return 2 * (a + i) + .5, 2 * (c + j) + .5, float(z[j, i])
def finden(Q, r, f):
    """jede richtige Note bekommt ihre genaue Stelle auf dem Bild; was nicht zu finden ist, bleibt offen"""
    K, R = Q[KOPF + [KLEIN]].max(0).copy(), Q[PAUSE].max(0).copy(); fest, offen = [], []; mitte = (r['staff'][0] + r['staff'][1]) / 2 * f
    for n in sorted(soll(r, f), key=lambda n: n['x'] is None):
        ruhe = n['y'] is None; q = R if ruhe else K; y0, y1 = (mitte - 3 * S0, mitte + 3 * S0) if ruhe else (n['y'] - .42 * S0, n['y'] + .42 * S0)
        g = gipfel(q, *((n['x'] - .8 * S0, n['x'] + .8 * S0) if n['x'] is not None else (n['von'] + .6 * S0, n['bis'] - .6 * S0)), y0, y1)
        if g and g[2] > (.05 if n['x'] is not None else .15): x, y = g[:2]
        elif n['x'] is not None and not ruhe: x, y = n['x'], n['y']
        else: offen.append(n); continue
        if ruhe and n['allein'] and Q[CH['Rw'], int(y / 2), int(x / 2)] > Q[n['k'], int(y / 2), int(x / 2)]: n['k'] = CH['Rw'] # ganze Pause für den ganzen Takt
        q[max(0, int(y / 2 - S0 * .2)):int(y / 2 + S0 * .2) + 1, max(0, int(x / 2 - S0 * .3)):int(x / 2 + S0 * .3) + 1] = 0; fest.append((n, x, y))
    return fest, offen

def lehre(net, r, g0, dev, sicher=.55, zweifel=.15):
    """Paar -> (Bild, Zeichen, Maske, Linienkarten) bei Linienabstand S0"""
    g, f = gross(r, g0); h, w = g.shape; Q = sehen(net, g, dev); H, W = Q.shape[1:]; s = S0 / 2; fest, offen = finden(Q, r, f)
    ys = [y for _, _, y in fest] + [r['staff'][0] * f, r['staff'][1] * f]; oben, unten = min(ys) - 1.2 * S0, max(ys) + 1.2 * S0; m = np.zeros((H, W), np.uint8)
    m[max(0, int(oben / 2)):int(unten / 2), max(0, int(r['bar'][0] * f / 2)):int(r['bar'][1] * f / 2)] = 1; pts = []; da = np.zeros((H, W), np.uint8)
    for n, x, y in fest:
        pts += [[k, x, y] for k in [n['k']] + n['zu']]; cv2.circle(da, (int(x / 2), int(y / 2)), int(s * .9), 1, -1)
        if n['k'] in KOPF[1:]: # Halsrichtung steht nicht im Paar: das Netz entscheidet, wenn es sich festlegt
            u, d = (gipfel(Q[CH[k]], x - .3 * S0, x + .3 * S0, y - .3 * S0, y + .3 * S0)[2] for k in ('up', 'down')); pts.append([CH['up' if u > d else 'down'], x, y])
    for a in PI:
        if a in EIGEN: continue
        q = Q[a]
        for y, x in zip(*np.where((q >= cv2.dilate(q, np.ones((5, 5)))) & (q > zweifel))):
            if q[y, x] >= sicher: pts.append([a, 2 * x + .5, 2 * y + .5])
            else: cv2.circle(m, (int(x), int(y)), int(max(2, s * .8)), 0, -1)
    # Köpfe über oder unter dem System, die nicht dazugehören, stehen vielleicht im Nachbarsystem: dort nichts behaupten
    q = Q[KOPF + [KLEIN]].max(0)
    for y, x in zip(*np.where((q >= cv2.dilate(q, np.ones((5, 5)))) & (q > zweifel) & (da == 0))):
        if not r['staff'][0] * f - S0 < 2 * y < r['staff'][1] * f + S0: cv2.circle(m, (int(x), int(y)), int(s * 1.2), 0, -1)
    for n in offen: m[:, max(0, int((n['x'] - S0 if n['x'] is not None else n['von'] + .5 * S0) / 2)):max(0, int((n['x'] + S0 if n['x'] is not None else n['bis'] - .5 * S0) / 2))] = 0
    P = np.float32(pts).reshape(-1, 3); m2 = m[P[:, 2].astype(int).clip(0, h - 1) // 2, P[:, 1].astype(int).clip(0, w - 1) // 2] > 0
    return g, P[m2], m * 255, (Q[LI] * 255).astype(np.uint8), len(fest), len(offen)
def blaetter(net, D, ziel, dev, je=24, breit=1500):
    """viele Ausschnitte zusammen auf eine Seite, sonst wären die Trainingsausschnitte fast leer"""
    os.makedirs(ziel, exist_ok=True)
    for f in glob.glob(os.path.join(ziel, '*.npz')): os.remove(f)
    L = [k for k in sorted(D) if not pruef(k, D[k][0])]; nr = gut = weg = 0
    for a in range(0, len(L), je):
        T = [t for t in (lehre(net, *D[k], dev) for k in L[a:a + je]) if len(t[1])]; gut += sum(t[4] for t in T); weg += sum(t[5] for t in T); x = y = z = 0; ort = []
        for t in T:
            h, w = t[0].shape
            if x and x + w > breit: x = 0; y += z; z = 0
            ort.append((x, y)); x += w + w % 2 + 8; z = max(z, h + h % 2 + 8)
        if not T: continue
        Hh, Bb = y + z, max(max(o[0] + t[0].shape[1] for o, t in zip(ort, T)), 330) + 8; Hh = max(Hh + Hh % 2, 330); Bb += Bb % 2
        img = np.full((Hh, Bb), 235, np.uint8); mk = np.zeros((Hh // 2, Bb // 2), np.uint8); kt = np.zeros((len(LI), Hh // 2, Bb // 2), np.uint8); P = []
        for (x, y), (g, p, m, q, _, _) in zip(ort, T):
            h, w = g.shape; img[y:y + h, x:x + w] = g; b, c = min(m.shape[0], Hh // 2 - y // 2), min(m.shape[1], Bb // 2 - x // 2)
            mk[y // 2:y // 2 + b, x // 2:x // 2 + c] = m[:b, :c]; kt[:, y // 2:y // 2 + b, x // 2:x // 2 + c] = q[:, :b, :c]; P.append(p + np.float32([0, x, y]))
        np.savez_compressed(os.path.join(ziel, f'p{nr:04d}.npz'), img=img, pts=np.concatenate(P), lines=np.zeros((0, 5), np.float32), s=np.float32(S0), maske=mk, karten=kt); nr += 1
    print(f'Berichtigte Takte: {len(L)} zum Lernen, {len(D) - len(L)} zur Prüfung zurückgehalten. {gut} Noten und Pausen gefunden, {weg} ohne sichere Stelle.'); return nr

def messen(net, D, dev, alle=False, schwelle=.4):
    """Anteil der Noten, die das Netz an der richtigen Stelle mit richtigem Wert sieht, und Zeichen, die es dazu erfindet (nur zurückgehaltene Takte)"""
    da = gut = zuviel = n = 0
    for k, (r, g0) in D.items():
        if not alle and not pruef(k, r): continue
        n += 1; g, f = gross(r, g0); Q = sehen(net, g, dev); q = Q[KOPF]; K = q.max(0); pk = (K >= cv2.dilate(K, np.ones((5, 5)))) & (K > schwelle); frei = [(2 * x + .5, 2 * y + .5, KOPF[int(q[:, y, x].argmax())]) for y, x in zip(*np.where(pk))]
        for t in soll(r, f):
            if t['y'] is None or t['k'] == KLEIN: continue
            da += 1; z = [p for p in frei if abs(p[1] - t['y']) < .45 * S0 and (abs(p[0] - t['x']) < .9 * S0 if t['x'] is not None else t['von'] < p[0] < t['bis'])]
            if z: b = min(z, key=lambda p: abs(p[1] - t['y'])); frei.remove(b); gut += b[2] == t['k']
        zuviel += sum(r['bar'][0] * f < x < r['bar'][1] * f and r['staff'][0] * f - S0 < y < r['staff'][1] * f + S0 for x, y, _ in frei)
    return dict(takte=n, noten=da, gut=gut, zuviel=zuviel)

if __name__ == '__main__': # python paare.py [Netz]: wie gut liest das Netz die gesammelten Takte?
    import lernen
    D = laden(); dev = lernen.geraet(); N = [x for x in sys.argv[1:] if not x.startswith('--')]; m = messen(lernen.laden(N[0] if N else os.path.join(HIER, 'start.pt'), dev).eval(), D, dev, True) if D else sys.exit('Im Ordner paare liegt noch nichts.')
    print(f"{m['takte']} Takte, {m['noten']} Noten: {100 * m['gut'] / max(1, m['noten']):.1f} % mit richtigem Wert gesehen, {m['zuviel']} erfunden")
