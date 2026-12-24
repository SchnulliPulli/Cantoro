"""Test mit echten Scans und bekannter Lösung: vergleicht die Lesungen aus echt.mjs Note für Note mit der Lösung.
   python echt.py grenzen                 welche Takte stehen auf welcher Seite? (einmal, schreibt seiten.json)
   python echt.py messen alt [neu]        Ergebnis je Stück, mit zweiter Lesung als Vergleich
   python echt.py text alt [neu]          dasselbe für den Liedtext (braucht wahrxml, siehe echt.mjs xml)
Ordner: testseiten/echt/{bild,loesung,wahr,<Lesungen>}. Gleicher Name = gleiches Stück (martin1, martin2 … sind Sätze von martin)."""
import collections, glob, json, os, re, statistics, sys
HIER = os.path.dirname(os.path.abspath(__file__)); ECHT = os.path.join(HIER, 'testseiten', 'echt'); MERK = os.path.join(ECHT, 'seiten.json')
def lade(f):
    with open(f, encoding='utf-8') as h: return json.load(h)
def noten(takt):
    """'0:67:48~ …' -> [(Einsatz, Ton, Länge, Triole)]"""
    o = []
    for q in takt.split(): a, b, c = q.split(':'); o.append((int(a), int(b), int(re.match(r'\d+', c)[0])))
    return o
hoch = lambda takte: [n[1] for t in takte for n in t] # mit Oktave, eindeutiger beim Suchen der Seitengrenzen
def lcs(a, b):
    """Länge der längsten gemeinsamen Folge, mit ganzen Zahlen als Bitfeldern"""
    if not a or not b: return 0
    M = collections.defaultdict(int)
    for i, x in enumerate(a): M[x] |= 1 << i
    V = voll = (1 << len(a)) - 1
    for x in b: u = V & M[x]; V = ((V + u) | (V - u)) & voll
    return len(a) - bin(V).count('1')
def loesungen():
    W = collections.defaultdict(list)
    for f in sorted(glob.glob(os.path.join(ECHT, 'wahr', '*.json'))):
        n = re.sub(r'\.(capx|musicxml|mxl)\.json$', '', os.path.basename(f)); W[re.sub(r'\d+$', '', n)].append((n, [[noten(t) for t in s] for s in lade(f)['lesung']]))
    # alle Sätze hintereinander
    return {k: dict(zeilen=[sum((s[i] for _, s in v), []) for i in range(len(v[0][1]))], saetze=[(n, len(s[0])) for n, s in v]) for k, v in W.items()}
def lesung(ordner, stueck):
    o = {}
    for f in glob.glob(os.path.join(ECHT, 'bild', stueck + '_*.png')):
        n = os.path.basename(f); s = int(re.search(r'_(\d+)\.png', n)[1]); q = os.path.join(ECHT, ordner, n + '.json'); o[s] = [[noten(t) for t in z] for z in lade(q)['lesung']] if os.path.exists(q) else None
    return dict(sorted(o.items()))
# ohne Oktave: der Tenor steht in vielen Capella-Dateien eine Oktave anders als im Druck
folge = lambda takte, voll=False: [(n[1] % 12, n[2]) if voll else n[1] % 12 for t in takte for n in t]
def zuordnung(A, B, voll=False):
    """Notenzeilen der Lesung auf Stimmen der Lösung, Reihenfolge bleibt -> (Treffer, [(Zeile, Stimme)])"""
    P = [[lcs(a, b) for b in B] for a in A]; D = [[(0, [])] * (len(B) + 1) for _ in range(len(A) + 1)]
    for i in range(1, len(A) + 1):
        for j in range(1, len(B) + 1): D[i][j] = max((D[i - 1][j], D[i][j - 1], (D[i - 1][j - 1][0] + P[i - 1][j - 1], D[i - 1][j - 1][1] + [(i - 1, j - 1)])), key=lambda q: q[0])
    return D[-1][-1]
def grenzen(ordner='alt'):
    """Seiten folgen aufeinander: gesucht sind die Grenzen, bei denen die meisten eindeutigen Tonfolgen auf ihrer Seite liegen"""
    W = loesungen(); M = {}; K = 5
    for st, w in W.items():
        Z = w['zeilen']; N = len(Z[0]); L = lesung(ordner, st); S = list(L); G = collections.defaultdict(list)
        for z in Z:
            q = [(n[1], m) for m, t in enumerate(z) for n in t]
            for i in range(len(q) - K): G[tuple(x[0] for x in q[i:i + K])].append(q[i + K // 2][1])
        summe = [] # je Seite: Stimmen für jeden Takt, aufaddiert
        for s in S:
            v = [0.] * N
            for z in L[s] or []:
                f = hoch(z)
                for i in range(len(f) - K):
                    g = G.get(tuple(f[i:i + K]), ())
                    if len(set(f[i:i + K])) > 2 and 0 < len(g) <= 6:
                        for m in g: v[m] += 1 / len(g)
            c = [0.]
            for x in v: c.append(c[-1] + x)
            summe.append(c)
        best = [0.] + [-1e9] * N; weg = []
        for c in summe: # beste Grenze b nach dieser Seite, von a aus; leere Seiten bekommen keine Takte
            neu = [0.] * (N + 1); von = [0] * (N + 1); hoch, a = -1e9, 0
            for b in range(N + 1):
                if best[b] - c[b] > hoch: hoch, a = best[b] - c[b], b
                neu[b], von[b] = hoch + c[b], a
                if best[b] >= neu[b] - 1e-9: neu[b], von[b] = best[b], b
            best = neu; weg.append(von)
        e = N; R = []
        for von in weg[::-1]: R.append([von[e], e]); e = von[e]
        R = R[::-1]; A = [[hoch(z) for z in L[s] or []] for s in S]; T = lambda i, a, b: zuordnung(A[i], [hoch(z[a:b]) for z in Z])[0]
        for i in range(len(S) - 1): # Takte ohne eindeutige Folge an der Grenze: Note für Note entscheiden
            j = i + 1
            if R[i][1] == R[i][0] or R[j][1] == R[j][0]: continue
            g0 = R[i][1]; lo, hi = max(R[i][0] + 1, g0 - 8), min(R[j][1] - 1, g0 + 8); a, b = max(R[i][0], lo - 10), min(R[j][1], hi + 10)
            g = max(range(lo, hi + 1), key=lambda g: (T(i, a, g) + T(j, g, b), -abs(g - g0)), default=g0); R[i][1] = R[j][0] = g
        M[st] = {str(s): r for s, r in zip(S, R) if r[1] > r[0]}
        print(f"{st}: {len(M[st])} von {len(L)} Seiten"); print('  ', ' '.join(f'{s}:{a + 1}-{b}' for s, (a, b) in M[st].items()), '| Sätze', w['saetze'])
    with open(MERK, 'w') as f: json.dump(M, f)
def silben(xml, a=0, b=None):
    """MusicXML -> je Notenzeile die Silben der Takte a bis b, alle Strophen, ohne Satzzeichen"""
    import xml.etree.ElementTree as ET
    o = []
    for p in ET.fromstring(xml).iter('part'):
        T = collections.defaultdict(lambda: collections.defaultdict(list)); n = 1
        for i, m in enumerate(p.findall('measure')):
            n = max([n] + [int(q.text) for q in m.iter('staves')])
            for q in m.findall('note'):
                for l in q.findall('lyric'):
                    s = re.sub(r'[^a-zäöüß]', '', ''.join(z.text or '' for z in l.findall('text')).lower().replace('ſ', 's'))
                    if s and i >= a and (b is None or i < b): T[int(q.findtext('staff', '1'))][l.get('number', '1')].append(s)
        o += [[s for v in sorted(T[k]) for s in T[k][v]] for k in range(1, n + 1)]
    return o
def text(*O):
    """Liedtext: wie viele Silben stehen bei der richtigen Stimme in der richtigen Reihenfolge, wie viele gehören nicht dahin?"""
    M = lade(MERK); W = loesungen()
    for o in O:
        for st, w in W.items():
            start = 0; ges = [0, 0, 0]; je = []; X = []
            for name, n in w['saetze']: X.append((start, n, open(os.path.join(ECHT, 'wahrxml', name + '.musicxml'), encoding='utf-8').read())); start += n
            for s, (a, b) in M.get(st, {}).items():
                f = os.path.join(ECHT, o, f'{st}_{int(s):02d}.png.json')
                if not os.path.exists(f): continue
                q = [silben(x, a - s0, b - s0) for s0, n, x in X if a < s0 + n and b > s0]; soll = [sum((z[i] for z in q), []) for i in range(len(q[0]))]; d = lade(f); ist = silben(d['xml']) if d.get('xml') else []
                n = sum(map(len, soll))
                if n < 5: continue
                t, _ = zuordnung(ist, soll); g = sum(map(len, ist)); ges[0] += n; ges[1] += t; ges[2] += g - t; je.append((t / n, int(s), n, g))
            if ges[0]: print(f"{st:10s} {o:12s} {len(je):3d} Seiten {ges[0]:5d} Silben · richtig {100 * ges[1] / ges[0]:5.1f} % · falsch oder zu viel {100 * ges[2] / ges[0]:5.1f} % · schwächste:", ', '.join(f'{s} ({100 * x:.0f} %)' for x, s, _, _ in sorted(je)[:8]))
def messen(*O):
    W = loesungen(); M = lade(MERK); alle = collections.defaultdict(lambda: [0, 0, 0, 0]); je = collections.defaultdict(dict)
    for o in O:
        for st, w in W.items():
            L = lesung(o, st)
            for s, (a, b) in M.get(st, {}).items():
                X = L.get(int(s)); B = [z[a:b] for z in w['zeilen']]; n = sum(len(folge(z)) for z in B)
                if not n or not all(os.path.exists(os.path.join(ECHT, q, f'{st}_{int(s):02d}.png.json')) for q in O): continue # nur Seiten, die alle gelesen haben
                t, paar = zuordnung([folge(z) for z in X or []], [folge(z) for z in B]); v = sum(lcs(folge(X[i], True), folge(B[j], True)) for i, j in paar); g = sum(len(folge(X[i])) for i, _ in paar)
                je[st, int(s)][o] = (t / n, v / n); q = alle[st, o]; q[0] += n; q[1] += t; q[2] += v; q[3] += max(0, g - t)
    print(f"{'':10s} {'Lesung':10s} {'Noten':>6s} {'Ton richtig':>12s} {'mit Wert':>9s} {'zu viel':>8s}")
    for st in W:
        for o in O:
            n, t, v, z = alle[st, o]
            if n: print(f'{st:10s} {o:10s} {n:6d} {100 * t / n:11.1f}% {100 * v / n:8.1f}% {100 * z / n:7.1f}%')
    for o in O: q = [sum(alle[st, o][i] for st in W) for i in range(4)]; print(f"{'zusammen':10s} {o:10s} {q[0]:6d} {100 * q[1] / q[0]:11.1f}% {100 * q[2] / q[0]:8.1f}% {100 * q[3] / q[0]:7.1f}%")
    if len(O) == 1: print('schwächste Seiten:', ', '.join(f'{st} {s} ({100 * d[O[0]][1]:.0f} %)' for (st, s), d in sorted(je.items(), key=lambda q: q[1][O[0]][1])[:14]))
    else:
        D = sorted(((d[O[1]][1] - d[O[0]][1], k) for k, d in je.items())); print('schlechter:', ', '.join(f'{k[0]} {k[1]} ({100 * x:+.0f})' for x, k in D[:8] if x < 0)); print('besser:', ', '.join(f'{k[0]} {k[1]} ({100 * x:+.0f})' for x, k in D[::-1][:8] if x > 0))
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['grenzen']: grenzen(*a[1:])
    elif a[:1] == ['messen'] and a[1:]: messen(*a[1:])
    elif a[:1] == ['text'] and a[1:]: text(*a[1:])
    else: print(__doc__)
