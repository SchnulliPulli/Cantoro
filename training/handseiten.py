"""Künstliche Handschrift: Verovio setzt die Noten wie in seiten.py, gezeichnet wird aber jeder Kopf, Hals, Balken und Bogen neu, jede Seite
von einer anderen erfundenen Hand. „alt“: Kiel- und Stahlfeder, winzige Köpfe, vergilbtes Papier, durchscheinende Rückseite.
„neu“: Kugelschreiber, Bleistift, Filzstift auf gedrucktem Notenpapier. Die Lage jedes Zeichens bleibt bekannt.

Liegen Sammlungen vor (hand.py), kommt ein Teil der Zeichen aus echten Handschriften: eine Seite nimmt sie immer von einem Schreiber."""
import glob, math, os, pickle, random, time, xml.etree.ElementTree as ET
import cv2, numpy as np
import feder, seiten as sz
from seiten import X, bbox, bez, nums, tag

HIER = os.path.dirname(os.path.abspath(__file__)); E = 180. # Linienabstand in den Einheiten von Verovio
KOEPFE = {'E0A2': 'ganz', 'E0A3': 'hohl', 'E0A4': 'voll'}
# Zeichen der Notenschrift -> Name im Baukasten echter Zeichen (hand.py); Bezugspunkt: m Mitte, u eigener Ursprung
BAU = {'E050': 'G', 'E062': 'F', 'E05C': 'C', 'E260': 'flat', 'E261': 'nat', 'E262': 'sharp', 'E4E5': 'Rq', 'E4E6': 'Re', 'E4E7': 'Rs', **{f'E08{i}': f'd{i}' for i in range(1, 10)}}

def welle(n, R, weit):
    """glatte Zufallslinie mit Werten um 0, eine Stütze je „weit“ Punkte"""
    k = max(2, int(n / max(1, weit)) + 2); return np.interp(np.linspace(0, k - 1, n), np.arange(k), np.float32([R.gauss(0, 1) for _ in range(k)]))
def feld(h, w, nr, weit):
    return cv2.resize(nr.normal(0, 1, (max(2, int(h / weit) + 2), max(2, int(w / weit) + 2))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)

class Hand:
    """eine erfundene Handschrift: alles, was ein Schreiber immer gleich macht"""
    def __init__(s, R, nr, S, alt, bau=None):
        s.R, s.nr, s.S, s.alt, s.bau, s.K = R, nr, S, alt, bau or {}, {}
        s.stift = S * (R.uniform(.07, .16) if alt else R.uniform(.09, .2)); s.druck = R.uniform(.1, .55) if alt else R.uniform(0, .2)
        s.unruhe = R.choice([.3, .6, 1, 1.4]) # von säuberlich bis eilig
        s.neig = R.gauss(0, .05) # so weit kippen die Hälse
        s.schief = R.gauss(.08 if alt else 0, .12); s.breit = R.uniform(.8, 1.2)
        s.kopf = R.choices(('punkt', 'oval', 'strich'), (5, 3, 1) if alt else (3, 4, 3))[0]
        s.gr = dict(punkt=(R.uniform(.24, .4), R.uniform(.8, 1.1)), oval=(R.uniform(.36, .56), R.uniform(.62, .85)), strich=(R.uniform(.4, .62), R.uniform(.28, .45)))[s.kopf]
        s.kipp = R.uniform(-.7, .1) if s.kopf != 'strich' else R.uniform(-1, -.35)
        s.hals = R.choices(('druck', 'mitte', 'rechts'), (3, 5, 2) if alt else (5, 3, 2))[0]; s.balken = S * R.uniform(.16, .5); s.fahne = R.choice(['schrift', 'bogen', 'strich'])
        s.pause = R.choices(('schrift', 'spiegel', 'zacke'), (3, 5 if alt else 0, 3))[0]; s.tinte = R.uniform(0, .12) if alt else R.uniform(0, .3)
        s.feder = feder.Schreiber(s); s.frei = {g for g in feder.FORMEN if R.random() < .8} # diese Zeichen zieht er frei, die übrigen sehen dem Druck ähnlich
        s.echt = {k: v for k, v in s.bau.items() if R.random() < .75}
    def ton(s): return min(.6, max(0, s.tinte + s.R.uniform(-.05, .1) * (1 + s.druck)))
    def strich(s, b, P, th=None, ruhe=1., ton=None):
        """Linienzug mit Unruhe und wechselndem Druck"""
        P = np.float32(P); th = th or s.stift; l = np.hypot(*np.diff(P, axis=0).T); g = float(l.sum())
        if g < .5: return
        n = max(3, int(g / 3)); u = np.concatenate([[0], np.cumsum(l)]); q = np.linspace(0, g, n); x, y = np.interp(q, u, P[:, 0]), np.interp(q, u, P[:, 1])
        a = s.unruhe * ruhe * s.S * .045; x = x + welle(n, s.R, 12) * a; y = y + welle(n, s.R, 12) * a
        W = np.clip(th * (1 + s.druck * .6 * welle(n, s.R, 14)), .6, None); t = int(255 * (s.ton() if ton is None else ton)); W = W + s.R.random() - .5; Q = np.round(np.stack([x, y], 1) * 16).astype(np.int32)
        for i in range(n - 1): cv2.line(b, Q[i].tolist(), Q[i + 1].tolist(), t, max(1, round(float(W[i]))), cv2.LINE_AA, 4)
    def fleck(s, b, x, y, rx, ry, w, hohl=False):
        a = np.linspace(0, 2 * math.pi, 22, endpoint=False); r = 1 + .1 * s.unruhe * (np.sin(a * 2 + s.R.uniform(0, 6)) + .6 * np.sin(a * 3 + s.R.uniform(0, 6))) * .6; u, v = rx * r * np.cos(a), ry * r * np.sin(a)
        P = np.stack([x + u * math.cos(w) - v * math.sin(w), y + u * math.sin(w) + v * math.cos(w)], 1)
        if hohl:
            k = s.R.randrange(22); P = np.roll(P, k, 0); s.strich(b, np.concatenate([P, P[:1 + s.R.randrange(3)]])[s.R.randrange(2):], s.stift * s.R.uniform(.9, 1.3), .4)
        else: cv2.fillPoly(b, [np.round(P * 16).astype(np.int32)], int(255 * s.ton()), cv2.LINE_AA, 4)
    def note(s, b, art, x, y, klein=1.):
        R, S = s.R, s.S * klein; x += R.gauss(0, .04) * S * s.unruhe; y += R.gauss(0, .05) * S * s.unruhe; w = s.kipp + R.gauss(0, .12)
        if art == 'voll': r, q = s.gr; r *= R.uniform(.88, 1.12); s.fleck(b, x, y, r * S, max(.8, r * q * S), w)
        else: r = R.uniform(.42, .56) * (1.15 if art == 'ganz' else 1); s.fleck(b, x, y, r * S, r * S * R.uniform(.68, .85), w * .5, True)
    def zeichen(s, g, d):
        """Zeichen aus der Notenschrift, von Hand nachgezogen: fünf Fassungen je Seite. -> (Bild 0..1 mit Tinte = 1, Ursprung x, y)"""
        if g in s.K: return s.R.choice(s.K[g])
        n = nums(d); x0, x1, y0, y1 = min(n[0::2]), max(n[0::2]), min(n[1::2]), max(n[1::2]); z = 4 * s.S / 250.; r = 30 # 250 Einheiten = ein Linienabstand, vierfach gezeichnet
        w, h = int((x1 - x0) * z) + 2 * r, int((y1 - y0) * z) + 2 * r; ax, ay = r - x0 * z, r + y1 * z
        if w > 900 or h > 1600: s.K[g] = [None]; return None
        m = 255 - sz.png(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}"><path transform="translate({ax:.1f},{ay:.1f}) scale({z:.4f},{-z:.4f})" d="{d}"/></svg>'); o = []
        for _ in range(5):
            a = s.unruhe * s.S * .16; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); k = 1 / s.breit; dx, dy = feld(h, w, s.nr, s.S * 2.2) * a, feld(h, w, s.nr, s.S * 2.2) * a
            q = cv2.remap(m, ax + (xx - ax) * k + (yy - ay) * s.schief + dx, ay + (yy - ay) + dy, cv2.INTER_LINEAR, borderValue=0)
            t = int(s.R.uniform(0, .13) * s.S * 4) # dünner: die Feder kennt keine fetten Striche; danach wieder etwas kräftiger
            if t > 1:
                e = cv2.erode(q, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (t, t)))
                if e.sum() > q.sum() * .4: q = e
            t = int(s.stift * 1.2)
            if t > 1: q = cv2.dilate(q, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (t, t)))
            o.append((cv2.resize(q, (max(1, w // 4), max(1, h // 4)), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, ax / 4, ay / 4))
        s.K[g] = o; return s.R.choice(o)
    def setzen(s, b, q, x, y, f=1.):
        """dunkler gewinnt"""
        if q is None: return
        m, ax, ay = q; w = s.R.gauss(0, 2.2) * s.unruhe; f *= s.R.uniform(.93, 1.07); h, v = m.shape; r = int(max(h, v) * .06) + 2; M = cv2.getRotationMatrix2D((ax, ay), w, f); H, W = int(h * f) + 2 * r, int(v * f) + 2 * r
        fx, fy = x - ax * f - r, y - ay * f - r; X0, Y0 = math.floor(fx), math.floor(fy); M[0, 2] += ax * f + r + fx - X0 - ax; M[1, 2] += ay * f + r + fy - Y0 - ay
        m = cv2.warpAffine(m, M, (W + 1, H + 1), flags=cv2.INTER_AREA if f < 1 else cv2.INTER_LINEAR); a0, b0 = max(0, X0), max(0, Y0); a1, b1 = min(b.shape[1], X0 + W + 1), min(b.shape[0], Y0 + H + 1)
        if a1 <= a0 or b1 <= b0: return
        k = 255 - m[b0 - Y0:b1 - Y0, a0 - X0:a1 - X0] * 255 * (1 - s.ton()); np.minimum(b[b0:b1, a0:a1], k.clip(0, 255).astype(np.uint8), out=b[b0:b1, a0:a1])
    def glyph(s, b, g, d, x, y, f, cx, cy):
        """x, y Ursprung; cx, cy Mitte; f Größe gegenüber dem Normalen"""
        n = BAU.get(g); S = s.S
        if n in s.echt: # echtes Zeichen aus einer Sammlung, auf 20 Punkte Linienabstand gebracht
            m, ax, ay, ur = s.R.choice(s.echt[n]); return s.setzen(b, (m, ax, ay), x if ur == 'xy' else cx, y if ur in ('y', 'xy') else cy, f * S / 20)
        if g in s.frei: return s.feder.male(b, g, cx, y if feder.LAGE.get(g, 1) else cy, f)
        if n == 'Rq' and s.pause != 'schrift':
            q = [(-.35, -.8), (.3, -.75), (-.1, 1)] if s.pause == 'spiegel' else [(-.3, -1.2), (.25, -.5), (-.2, 0), (.3, .5), (-.1, 1.1)]
            return s.strich(b, [(cx + u * S, cy + v * S) for u, v in q], s.stift * 1.4)
        if 'E240' <= g <= 'E24F' and s.fahne != 'schrift':
            k = (int(g, 16) - 0xE240) // 2 + 1; v = 1 if (int(g, 16) - 0xE240) % 2 == 0 else -1
            for i in range(k):
                t = y + v * i * .75 * S * f; q = [(0, 0), (.5, .45), (.95, 1.1), (.75, 1.9)] if s.fahne == 'bogen' else [(0, 0), (1.0, .9)]
                s.strich(b, [(x + u * S * f, t + v * w * S * f) for u, w in q], s.stift * 1.3)
            return
        s.setzen(b, s.zeichen(g, d), x, y, f)

def verziehen(b, pts, lines, R, nr, S):
    """Zeilen steigen und fallen, Abstände schwanken: Bild und Lösung werden gemeinsam verzogen"""
    h, w = b.shape; D = sum(np.stack([feld(h, w, nr, S * z) * S * a * f for f in (.7, 1)]) for z, a in ((35, R.uniform(0, .5)), (7, R.uniform(0, .13))))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); b = cv2.remap(b, xx - D[0], yy - D[1], cv2.INTER_LINEAR, borderValue=255)
    def hin(P): P = np.float32(P); i = np.round(P).astype(int); return P + D[:, i[:, 1].clip(0, h - 1), i[:, 0].clip(0, w - 1)].T
    p = [[a, *q] for a, q in zip(pts[:, 0], hin(pts[:, 1:]))]; o = []
    for l in lines: # lange Linien in Stücken, damit sie der Biegung folgen
        n = max(1, math.ceil(math.hypot(l[3] - l[1], l[4] - l[2]) / (4 * S))); Q = hin(np.stack([np.linspace(l[1], l[3], n + 1), np.linspace(l[2], l[4], n + 1)], 1)); o += [[l[0], *Q[i], *Q[i + 1]] for i in range(n)]
    return b, np.float32(p), np.float32(o).reshape(-1, 5)
def papier(b, R, nr, alt, S):
    """Papier und Tinte; b: Zeichnung in Grau"""
    h, w = b.shape; f = b.astype(np.float32) / 255
    if R.random() < .25: return b # sauber freigestellt oder schwarzweiß kopiert
    if R.random() < (.55 if alt else .25): f = 1 - (1 - f) * np.clip(1 - np.abs(feld(h, w, nr, S * R.uniform(1.5, 8))) * R.uniform(.1, .5), .25, 1) # blasse Stellen
    p = 1 - np.clip(feld(h, w, nr, max(h, w) / R.uniform(2, 7)) * R.uniform(0, .07) + feld(h, w, nr, S * 1.5) * R.uniform(0, .025), -.1, .4)
    if alt:
        for _ in range(R.choice([0, 0, 1, 3, 6])): # Flecken
            r = R.uniform(1, 9) * S; x, y = R.uniform(0, w), R.uniform(0, h); X0, X1, Y0, Y1 = (int(np.clip(v, 0, z)) for v, z in ((x - 2 * r, w), (x + 2 * r, w), (y - 2 * r, h), (y + 2 * r, h)))
            if X1 > X0 and Y1 > Y0: yy, xx = np.mgrid[Y0:Y1, X0:X1]; p[Y0:Y1, X0:X1] *= 1 - R.uniform(.05, .3) / (1 + np.exp(((np.hypot(xx - x, yy - y) / r - 1) * R.uniform(4, 18)).clip(-30, 30)))
        if R.random() < .5: j = cv2.GaussianBlur(np.roll(f[:, ::-1], R.randint(-int(3 * S), int(3 * S)), 0), (0, 0), S * R.uniform(.06, .22)); p *= 1 - (1 - j) * R.uniform(.05, .32) # Tinte der Rückseite
    f = f * p * R.uniform(.8, 1); return (f.clip(0, 1) * 255).astype(np.uint8)

def malen(svg, q, S, H):
    """zeichnet die Seite neu; q: Bildpunkte je Punkt der Ausgabe von seiten.label"""
    root = ET.fromstring(svg); W = float(root.get('width').replace('px', '')); hh = float(root.get('height').replace('px', '')); d = {p.get('id').split('-')[0]: p.get('d') for p in root.iter() if tag(p) == 'path' and (p.get('id') or '').startswith('E')}; B = {g: bbox(v) for g, v in d.items()}
    inner = [e for e in root.iter() if tag(e) == 'svg' and 'definition-scale' in e.get('class', '')][0]; k = W / nums(inner.get('viewBox'))[2] * q; b = np.full((int(hh * q), int(W * q)), 255, np.uint8); R = H.R; rest = []; linien = []; koepfe = []; haelse = []
    def lauf(e, ox, oy, c0, klein):
        c = (e.get('class') or '').split(' ')[0]
        if tag(e) == 'g' and 'translate' in (e.get('transform') or ''): m = nums(e.get('transform')); ox += m[0]; oy += m[1]
        if c in ('slur', 'tie'):
            for z in e.iter():
                n = nums(z.get('d')) if tag(z) == 'path' else []
                if len(n) >= 14: p = np.array(n[:14]).reshape(7, 2) + [ox, oy]; H.strich(b, (bez(*p[:4]) + bez(*p[3:7])[::-1]) / 2 * k, H.stift * R.uniform(.8, 1.2), 2)
            return
        ps = [z for z in e if tag(z) == 'path'] if c == 'staff' else []
        if len(ps) == 5: linien.append([[v + o for v, o in zip(nums(z.get('d')), (ox, oy, ox, oy))] for z in ps])
        for z in e:
            t = tag(z)
            if z in ps and len(ps) == 5: continue
            if t in ('g', 'svg'): lauf(z, ox, oy, c or c0, klein)
            elif t == 'use':
                m = nums(z.get('transform')); g = z.get(X)[1:].split('-')[0]; x, y, f = (ox + m[0]) * k, (oy + m[1]) * k, m[2] / .72; v = B.get(g, (0, 0, 0, 0)); cx, cy = x + m[2] * (v[0] + v[1]) / 2 * k, y - m[2] * (v[2] + v[3]) / 2 * k
                if c == 'notehead' and g in KOEPFE: koepfe.append((cx, y)); rest.append(lambda g=g, cx=cx, y=y, f=f: H.note(b, KOEPFE[g], cx, y, f))
                elif g in d: rest.append(lambda a=(g, d[g], x, y, f, cx, cy): H.glyph(b, *fahne(a)))
            elif t == 'path':
                n = nums(z.get('d'))
                if len(n) == 4:
                    P = [((ox + n[0]) * k, (oy + n[1]) * k), ((ox + n[2]) * k, (oy + n[3]) * k)]
                    if c == 'stem': haelse.append(P)
                    else: th = float(z.get('stroke-width') or 20) * k; rest.append(lambda P=P, th=th: H.strich(b, P, max(H.stift, th if th > .3 * S else H.stift), 1.2))
            elif t == 'polygon':
                P = (np.array(nums(z.get('points'))).reshape(-1, 2) + [ox, oy]) * k
                if len(P) == 4: P = P[np.argsort(P[:, 0])]; a, u = P[:2].mean(0), P[2:].mean(0); rest.append(lambda a=a, u=u: H.strich(b, [a, u], H.balken * R.uniform(.85, 1.15), 1.4))
            elif t == 'polyline': P = (np.array(nums(z.get('points'))).reshape(-1, 2) + [ox, oy]) * k; rest.append(lambda P=P: H.strich(b, P, None, 1.2))
            elif t == 'rect': x, y, w, h = (float(z.get(i)) for i in ('x', 'y', 'width', 'height')); rest.append(lambda x=(ox + x) * k, y=(oy + y) * k, w=w * k, h=h * k: H.strich(b, [(x + w / 2, y), (x + w / 2, y + h)] if h > w else [(x, y + h / 2), (x + w, y + h / 2)], max(1, min(w, h)), .8))
            elif t == 'ellipse': r = float(z.get('rx')) * k * R.uniform(.8, 1.3); rest.append(lambda x=(ox + float(z.get('cx'))) * k, y=(oy + float(z.get('cy'))) * k, r=r: H.fleck(b, x, y, max(.8, r), max(.8, r), 0))
            elif t == 'text' and c0 != 'pgHead': # Liedtext und Angaben als Gekritzel: dort steht nie eine Note
                x, y = z.get('x'), z.get('y'); s = ''.join(z.itertext()).strip()
                if x and y and s: rest.append(lambda x=(ox + float(x)) * k, y=(oy + float(y)) * k, s=s: schreiben(b, H, s, x, y))
    lauf(inner, 0, 0, '', 1.)
    # Notenlinien: Rastral (alle fünf wackeln gemeinsam) oder gedrucktes Notenpapier
    ras = H.alt and R.random() < .75; th = max(1, S * R.uniform(.05, .13)); tl = R.uniform(0, .45); jj = {}
    for L in linien:
        n = max(8, int((L[0][2] - L[0][0]) * k / 4)); key = round(L[0][1]); g = jj.setdefault(key, R.uniform(.03, .1) * S if ras else 0); ge = welle(n, R, 30) * g
        for z in L:
            x = np.linspace(z[0], z[2], n) * k; y = np.linspace(z[1], z[3], n) * k + ge + (welle(n, R, 25) * g * .35 if ras else 0); y[0] = z[1] * k; y[-1] = z[3] * k
            Q = np.round(np.stack([x, y], 1) * 16).astype(np.int32)
            if not ras: cv2.polylines(b, [Q], False, int(255 * tl), max(1, round(th)), cv2.LINE_AA, 4)
            else:
                for i in range(n - 1):
                    if R.random() > .012: cv2.line(b, Q[i].tolist(), Q[i + 1].tolist(), int(255 * min(.7, tl + R.uniform(0, .15))), max(1, int(th + R.random())), cv2.LINE_AA, 4)
    enden = [] # Halsende im Satz -> gezeichnet: dort sitzt das Fähnchen
    for P in haelse: # Hals an die gewohnte Stelle des Schreibers rücken
        (x0, y0), (x1, y1) = P; o, u = min(y0, y1), max(y0, y1); K = [c for c in koepfe if abs(c[0] - x0) < 1.1 * S and o - .6 * S < c[1] < u + .6 * S]; dx = 0
        if K:
            m = float(np.mean([c[0] for c in K])); rauf = max(K, key=lambda c: c[1])[1] > u - 1.2 * S and min(K, key=lambda c: c[1])[1] > o + 1.4 * S
            ziel = x0 if H.hals == 'druck' else m if H.hals == 'mitte' else m + .35 * S; dx = ziel - x0; dx = float(np.clip(dx, -.62 * S, .62 * S))
            if rauf: u = max(c[1] for c in K)
            else: o = min(c[1] for c in K)
        l = (R.gauss(0, .04) * H.unruhe + H.neig) * (u - o) / 2; enden += [((x0, min(y0, y1)), (x0 + dx + l, o)), ((x0, max(y0, y1)), (x0 + dx - l, u))]; H.strich(b, [(x0 + dx + l, o), (x0 + dx - l, u)], None, .9)
    def fahne(a):
        if not 'E240' <= a[0] <= 'E24F' or not enden: return a
        p, z = min(enden, key=lambda e: abs(e[0][0] - a[2]) + abs(e[0][1] - a[3])); return (a[0], a[1], z[0], z[1], *a[4:]) if abs(p[0] - a[2]) + abs(p[1] - a[3]) < S else a
    for f in rest: f()
    return b
def schreiben(b, H, s, x, y):
    """Schreibschrift, die keine ist: Bögen und Schlaufen in Wortlänge"""
    R, S = H.R, H.S; h = S * R.uniform(.5, .8); P = [(x, y)]
    for c in s[:40]:
        if c == ' ': H.strich(b, P, None, .5); x += h; P = [(x, y)]; continue
        o = h * (2 if c in 'bdfhklt' or c.isupper() else 1); u = h * .9 if c in 'gjpqyf' else 0
        for dx, dy in ((.3, -o * R.uniform(.8, 1.1)), (.15, -o * .4), (.2, u * R.uniform(.8, 1.1)), (.2, 0)): x += dx * h * R.uniform(.6, 1.5); P.append((x, y + dy))
    H.strich(b, P, None, .5)

def baukasten(ort):
    """echte Zeichen, nach Schreibern geordnet: {gruppe: [{Name: [(Bild, x, y, Bezug)]}]}"""
    o = dict(alt=[], neu=[])
    for f in glob.glob(os.path.join(ort, '*.pkl')) if ort else []:
        with open(f, 'rb') as z: d = pickle.load(z) # nur selbst erzeugte Dateien aus arbeit_hand
        o[d['gruppe']].append(d['zeichen'])
    return o
def seite(R, nr, t, files, bau):
    alt = R.random() < .5; frei = {k: v for k, v in files.items() if k}; q = R.choices(('eigen', 'frei', 'chor', 'zufall'), (15 if files.get('') else 0, 45 if frei else 0, 20, 20))[0]
    f = R.choice(files['']) if q == 'eigen' else R.choice(frei[R.choices(list(frei), [sz.W.get(k, 1.2) for k in frei])[0]]) if q == 'frei' else None
    o = sz.opts(R, R.choice(['Leland', 'Bravura', 'Petaluma', 'Leipzig'])); o.update(pageHeight=R.choice([1600, 2100, 2970]), adjustPageHeight=False, condense='none', beamMaxSlope=R.randint(4, 20), spacingLinear=round(R.uniform(.2, .36), 2))
    t.resetOptions(); t.setOptions(o)
    if f and f.endswith('.musicxml'): ok = t.loadData(open(f, encoding='utf-8').read())
    elif f: ok = t.loadFile(f)
    elif q == 'chor': import chorsatz; ok = t.loadData(chorsatz.satz(R))
    else: import zufall; ok = t.loadData(zufall.piece(R))
    n = t.getPageCount() if ok else 0
    for pg in R.sample(range(1, n + 1), min(n, 2 if f else 1)):
        svg = t.renderToSVG(pg); pts, lines, sp = sz.label(svg, t)
        if len(pts) < 30 or sp <= 0: continue
        S = R.uniform(10, 15); z = S / sp; B = bau['alt' if alt else 'neu'] or bau['neu' if alt else 'alt']; H = Hand(R, nr, S, alt, R.choice(B) if B and R.random() < .7 else None)
        P = np.float32([[a, x * z, y * z] for a, x, y in pts]); L = np.float32([[l[0]] + [v * z for v in l[1:]] for l in lines]).reshape(-1, 5)
        H.S *= 2; H.stift *= 2; H.balken *= 2; b = malen(svg, z * 2, S * 2, H); b = cv2.resize(b, (b.shape[1] // 2, b.shape[0] // 2), interpolation=cv2.INTER_AREA) # doppelt so groß gezeichnet, damit die Striche glatt sind
        if b.size > 9e6: continue
        b, P, L = verziehen(b, P, L, R, nr, S); yield dict(img=papier(b, R, nr, alt, S), pts=P, lines=L, s=S, hand=np.int8(alt))
def arbeiter(out, seed, puls, stop, gross=None):
    try: import signal; signal.signal(signal.SIGINT, signal.SIG_IGN)
    except Exception: pass
    cv2.setNumThreads(1); R = random.Random(seed); nr = np.random.RandomState(seed % 2**32); t = sz.tk(); files = sz.stuecke(); bau = baukasten(gross); k = 0
    while not stop.value:
        puls.value = time.time()
        try:
            for d in seite(R, nr, t, files, bau):
                f = os.path.join(out, f'{seed}_{k:05d}'); np.savez_compressed(f + '.tmp.npz', **d); os.replace(f + '.tmp.npz', f + '.npz'); k += 1
        except Exception: pass # einzelne Stücke, die Verovio nicht setzen kann
def erzeugen(out, n, prozesse, seed=None, bau=None): return sz.erzeugen(out, n, prozesse, seed, bau, arbeiter)
