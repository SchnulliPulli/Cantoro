"""Zufälliger Chorsatz als MusicXML: 1 bis 8 Stimmen, mehrere Strophen, lange Noten alter Musik, alle Arten von Triolen,
Quintolen, Sextolen und kurze Bögen. Ergänzt zufall.py, dort kommt davon kaum etwas vor."""
V = 240 # Zeiteinheiten je Viertel, durch 3 und 5 teilbar
SILBEN = 'Ky ri e lei son Chri ste Glo ria in ex cel sis De o et ter ra pax ho mi ni bus San ctus Do nus Sa ba oth Be ne di Ag nus qui tol lis pec ca ta mun di do na no bis Herr Gott lo bet den Her ren al le Hei den freu et euch mit mei ne See le singt dem ein neu es Lied Je su Freu de Him mel und Er den Lord my heart is wait ing Al le lu ja A men'.split()
WERTE = [(8, 'breve', 0), (6, 'whole', 1), (4, 'whole', 0), (3, 'half', 1), (2, 'half', 0), (1.5, 'quarter', 1), (1, 'quarter', 0), (.75, 'eighth', 1), (.5, 'eighth', 0), (.25, '16th', 0), (.125, '32nd', 0)]
NAME = {w: (n, p) for w, n, p in WERTE}
# Gruppen: Dauer in Vierteln, Zahl im Zähler und Nenner, Noten als (Anteil, Name, Punkte)
GRUPPEN = [
    (1, 3, 2, [(1 / 3, 'eighth', 0)] * 3), (1, 3, 2, [(2 / 3, 'quarter', 0), (1 / 3, 'eighth', 0)]), (1, 3, 2, [(1 / 3, 'eighth', 0), (2 / 3, 'quarter', 0)]),
    (1, 3, 2, [(.5, 'eighth', 1), (1 / 6, '16th', 0), (1 / 3, 'eighth', 0)]), (1, 3, 2, [(1 / 3, 'eighth', 0), (1 / 6, '16th', 0), (1 / 6, '16th', 0), (1 / 3, 'eighth', 0)]),
    (2, 3, 2, [(2 / 3, 'quarter', 0)] * 3), (2, 3, 2, [(4 / 3, 'half', 0), (2 / 3, 'quarter', 0)]), (2, 3, 2, [(2 / 3, 'quarter', 0), (4 / 3, 'half', 0)]),
    (2, 3, 2, [(2 / 3, 'quarter', 0), (1 / 3, 'eighth', 0), (1 / 3, 'eighth', 0), (2 / 3, 'quarter', 0)]), (4, 3, 2, [(4 / 3, 'half', 0)] * 3),
    (.5, 3, 2, [(1 / 6, '16th', 0)] * 3), (1, 5, 4, [(.2, '16th', 0)] * 5), (2, 5, 4, [(.4, 'eighth', 0)] * 5), (1, 6, 4, [(1 / 6, '16th', 0)] * 6), (2, 6, 4, [(1 / 3, 'eighth', 0)] * 6)]
SCHL = {'G': ('G', 2, 0, 34), 'G8': ('G', 2, -1, 27), 'F': ('F', 4, 0, 22), 'C1': ('C', 1, 0, 32), 'C3': ('C', 3, 0, 28), 'C4': ('C', 4, 0, 26)}
SATZ = [['G', 'G', 'G8', 'F']] * 5 + [['G', 'G', 'G', 'G8', 'F'], ['G', 'G', 'G8', 'G8', 'F'], ['G', 'F'], ['G', 'F'], ['G'], ['G', 'G'], ['G8', 'G8', 'F', 'F'], ['G', 'G', 'G8'], ['G', 'C3', 'C4', 'F'], ['G', 'G', 'G8', 'F'] * 2]

def satz(R):
    K = R.choice(SATZ); alt = R.random() < .35 # alte Musik: halbe und ganze Noten, Brevis
    b, bt = R.choice([(4, 2), (4, 2), (2, 2), (3, 2), (3, 1), (2, 2)] if alt else [(4, 4), (4, 4), (3, 4), (2, 4), (6, 4), (3, 2), (6, 8), (5, 4)]); L = b * 4 / bt
    fif = R.choice([0, 0, -1, -1, 1, 2, -2, 3, -3, 4, -4, 5, -5]); acc = R.choice([.02, .06, .15]); quote = R.choice([0, .05, .12, .3]); nm = R.randint(6, 16); mel = R.choice([.08, .2, .35]); stroph = R.choice([0, 1, 1, 1, 2, 3, 4]); gemeinsam = R.random() < .5
    zwei = len(K) == 2 and R.random() < .6; akk = 0 if len(K) > 2 else R.choice([0, 0, .3]); dyn = R.choice([0, .05, .15]); lebhaft = R.random(); namen = R.choice([['Sopran', 'Alt', 'Tenor', 'Bass'], ['S', 'A', 'T', 'B'], ['Cantus', 'Altus', 'Tenor', 'Bassus'], None]); klammer = len(K) > 1
    X = ['<score-partwise version="3.1">']
    if R.random() < .4: X.append(f'<work><work-title>{" ".join(R.sample(SILBEN, 3))}</work-title></work>')
    X.append('<part-list>' + ('<part-group type="start" number="1"><group-symbol>bracket</group-symbol>' + ('<group-barline>yes</group-barline>' if R.random() < .4 else '') + '</part-group>' if klammer else ''))
    for i in range(len(K)): X.append(f'<score-part id="P{i}"><part-name>{namen[i % 4] if namen else ""}</part-name></score-part>')
    X.append(('<part-group type="stop" number="1"/>' if klammer else '') + '</part-list>')

    def rhythmus():
        o = []; t = 0.
        while t < L - 1e-6:
            r = L - t
            G = [g for g in GRUPPEN if g[0] <= r + 1e-6 and abs(t / min(g[0], 1) - round(t / min(g[0], 1))) < 1e-6]
            if G and R.random() < quote: g = R.choice(G); o += [(a, n, p, g, i) for i, (a, n, p) in enumerate(g[3])]; t += g[0]; continue
            C = [w for w, _, _ in WERTE if w <= r + 1e-6]
            voll = abs(t - round(t)) < 1e-6; halb = abs(t * 2 - round(t * 2)) < 1e-6
            g = [{8: 2, 6: 1.5, 4: 4, 3: 2.5, 2: 6, 1.5: 1.5, 1: 4, .5: 1.2}.get(w, 0) if alt else {4: 1, 3: .8, 2: 2.5, 1.5: 1.6, 1: 5, .75: .5, .5: 3 + 3 * lebhaft, .25: 1.5 * lebhaft, .125: .1 * lebhaft}.get(w, 0) for w in C]
            if not voll: g = [q if w <= (.5 if halb else .25) or (halb and w == 1 and R.random() < .2) else 0 for w, q in zip(C, g)]
            if not sum(g): g = [1 if w == min(C, key=lambda c: abs(c - min(r, (.5 if halb else .25)))) else 0 for w in C]
            w = R.choices(C, g)[0]; o.append((w, *NAME[w], None, 0)); t += w
        if abs(sum(q[0] for q in o) - L) > 1e-6: return [(L, *NAME[L], None, 0)] if L in NAME else rhythmus()
        return o
    fest = [rhythmus() for _ in range(nm)] # Choral: alle Stimmen im gleichen Rhythmus
    for pi, k in enumerate(K):
        z, zl, okt, mitte = SCHL[k]; X.append(f'<part id="P{pi}">'); stimmen = 2 if zwei else 1; p = [mitte + (2 if zwei else 0), mitte - 2]; bogen = [False] * 2; halt = [False] * 2
        for m in range(nm):
            X.append(f'<measure number="{m + 1}">')
            if not m:
                sy = {(4, 4): R.choice(['', ' symbol="common"']), (2, 2): R.choice(['', ' symbol="cut"'])}.get((b, bt), '')
                X.append(f'<attributes><divisions>{V}</divisions><key><fifths>{fif}</fifths></key><time{sy}><beats>{b}</beats><beat-type>{bt}</beat-type></time><clef><sign>{z}</sign><line>{zl}</line>' + (f'<clef-octave-change>{okt}</clef-octave-change>' if okt else '') + '</clef></attributes>')
            if R.random() < dyn: X.append(f'<direction placement="above"><direction-type><dynamics><{R.choice(["p", "f", "mf", "mp", "pp", "ff"])}/></dynamics></direction-type></direction>')
            for v in range(stimmen):
                if v: X.append(f'<backup><duration>{round(L * V)}</duration></backup>')
                if not bogen[v] and not halt[v] and R.random() < (.1 if len(K) > 2 else .03): X.append(f'<note><rest measure="yes"/><duration>{round(L * V)}</duration><voice>{v + 1}</voice></note>'); continue
                rh = fest[m] if gemeinsam and R.random() < .8 else rhythmus(); n = len(rh); t = 0.; balk = [None] * n; g = []
                pause = [R.random() < .06 and not (i == 0 and (bogen[v] or halt[v])) for i in range(n)]
                def schluss():
                    if len(g) > 1:
                        for j, q in enumerate(g): balk[q] = 'begin' if not j else 'end' if j == len(g) - 1 else 'continue'
                    g.clear()
                buendel = R.random() < (.35 if stroph else .85) # Gesang: oft Fähnchen statt Balken
                for i, (d, ty, _, gr, _) in enumerate(rh):
                    if ty not in ('eighth', '16th', '32nd') or pause[i]: schluss()
                    else:
                        if abs(t - round(t)) < 1e-6 or (gr and rh[i][4] == 0): schluss()
                        if buendel or gr: g.append(i)
                    t += d
                schluss()
                for i, (d, ty, pu, gr, gi) in enumerate(rh):
                    basis = f'<duration>{round(d * V)}</duration><voice>{v + 1}</voice><type>{ty}</type>' + '<dot/>' * pu; tm = f'<time-modification><actual-notes>{gr[1]}</actual-notes><normal-notes>{gr[2]}</normal-notes></time-modification>' if gr else ''
                    tu = '' if not gr else '<tuplet type="start" bracket="yes"/>' if gi == 0 and R.random() < .5 else '<tuplet type="start"/>' if gi == 0 else '<tuplet type="stop"/>' if gi == len(gr[3]) - 1 else ''
                    if pause[i]: X.append(f'<note><rest/>{basis}{tm}' + (f'<notations>{tu}</notations>' if tu else '') + '</note>'); continue
                    gehalten = halt[v]
                    if not gehalten: p[v] = max(mitte - 6, min(mitte + 7, p[v] + R.choice([-4, -3, -2, -1, -1, -1, 0, 0, 1, 1, 1, 2, 3, 4])))
                    folgt = i + 1 < n and not pause[i + 1]; halt[v] = folgt and not gr and not rh[i + 1][3] and R.random() < .05
                    no = tu + ('<tied type="stop"/>' if gehalten else '') + ('<tied type="start"/>' if halt[v] else ''); war = bogen[v]
                    if bogen[v] and (not folgt or R.random() < .6): no += '<slur number="1" type="stop"/>'; bogen[v] = False
                    elif not bogen[v] and folgt and not halt[v] and R.random() < mel: no += '<slur number="1" type="start"/>'; bogen[v] = True # meist nur zwei Noten
                    if R.random() < .025: no += '<fermata/>'
                    toene = [p[v]] + ([p[v] - R.choice([2, 2, 3, 5])] if R.random() < akk and not gehalten and not halt[v] else [])
                    for q, h in enumerate(toene):
                        st = 'CDEFGAB'[h % 7]; F = 'FCGDAEB'; vz = 1 if fif > 0 and st in F[:fif] else -1 if fif < 0 and st in F[::-1][:-fif] else 0; neu = R.choice([1, -1, 0]) if R.random() < acc and not gehalten else None; a = vz if neu is None else neu
                        ly = ''
                        if q == 0 and v == 0 and stroph and not war and not gehalten:
                            for s in range(stroph): ly += f'<lyric number="{s + 1}"><syllabic>{R.choice(["single", "begin", "middle", "end"])}</syllabic><text>{R.choice(SILBEN)}</text></lyric>'
                        X.append('<note>' + ('<chord/>' if q else '') + f'<pitch><step>{st}</step><alter>{a}</alter><octave>{h // 7}</octave></pitch><duration>{round(d * V)}</duration>' + ('<tie type="stop"/>' if gehalten else '') + ('<tie type="start"/>' if halt[v] else '') + basis.split('</duration>', 1)[1]
                                 + (f'<accidental>{ {1: "sharp", -1: "flat", 0: "natural"}[a]}</accidental>' if neu is not None else '') + tm + (f'<stem>{"down" if v else "up"}</stem>' if stimmen > 1 else '') + (f'<beam number="1">{balk[i]}</beam>' if balk[i] and not q else '') + (f'<notations>{no}</notations>' if no and not q else '') + ly + '</note>')
            if m == nm - 1: X.append('<barline location="right"><bar-style>light-heavy</bar-style></barline>')
            X.append('</measure>')
        X.append('</part>')
    return ''.join(X) + '</score-partwise>'
