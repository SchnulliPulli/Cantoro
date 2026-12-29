"""Gedruckte Noten aller Art, neu und alt: Klavier, Soloinstrumente, Leadsheets, Gitarre, Lied mit Klavier, Streicher, Orchester,
Anfängerhefte, Gesangbuch, Volksmusik. seiten.py übt vor allem Chorsätze und Klassik, hier kommt der Rest dazu.

Verovio kennt fünf Notenschriften. Hier werden die Zeichen im fertigen SVG gegen die aus zwölf freien Schriften getauscht (schriften.bin,
SIL Open Font License, siehe SCHRIFTEN.txt); die Lage der Zeichen rechnet seiten.label aus den neuen Umrissen. „alt“ ahmt Drucke des 18. bis
frühen 20. Jahrhunderts nach: alte Pausen und C-Schlüssel, zugelaufene und ausgebrochene Stellen, wellige Linien, fleckiges Papier.

Eigene Stücke (MusicXML, MXL, MEI, Humdrum, ABC) im Ordner „noten“ werden mitbenutzt, je mehr Verschiedenes, desto besser."""
import glob, math, os, pickle, random, re, time, zlib
import cv2, numpy as np
import seiten as sz

HIER = os.path.dirname(os.path.abspath(__file__)); NOTEN = os.path.join(HIER, 'noten')
ARTEN = dict(klavier=5, solo=3, lead=2.5, gitarre=2, lied=2.5, streicher=2, orchester=2, anfang=1.5, gesangbuch=1.5, folk=2)
FREMD = 'sebastian' # diese Schrift wird nie gelernt: an ihr zeigt sich, ob das Netz auch mit unbekannten Schriften zurechtkommt
JAZZ = ['finaleash', 'finalebroadway', 'finalejazz', 'musejazz', 'petaluma']
_F = None
def schriften():
    global _F
    if _F is None: _F = pickle.loads(zlib.decompress(open(os.path.join(HIER, 'schriften.bin'), 'rb').read())) # liegt dem Paket bei
    return _F

# ---- Musik erfinden: Zeiten in 48steln einer Viertel, Tonhöhen als Stufen (C4 = 28) ----
TY = {192: ('whole', 0), 144: ('half', 1), 96: ('half', 0), 72: ('quarter', 1), 48: ('quarter', 0), 36: ('eighth', 1), 24: ('eighth', 0), 18: ('16th', 1), 12: ('16th', 0), 9: ('32nd', 1), 6: ('32nd', 0), 3: ('64th', 0)}
SCHL = dict(G=('G', 2, '', 34), F=('F', 4, '', 22), C3=('C', 3, '', 28), C4=('C', 4, '', 26), G8=('G', 2, '<clef-octave-change>-1</clef-octave-change>', 27), G8a=('G', 2, '<clef-octave-change>1</clef-octave-change>', 41))
class N: # ein Zeitpunkt einer Stimme
    __slots__ = ('d', 'p', 'pause', 't3', 'balken', 'zus', 'vor', 'hals', 'text')
    def __init__(s, d, p=None, t3=0): s.d, s.p, s.pause, s.t3, s.balken, s.zus, s.vor, s.hals, s.text = d, p or [], not p, t3, '', [], [], '', None
def rhythmus(R, L, schlag, dicht):
    """dicht 0..1: von Halben und Vierteln bis zu Sechzehnteln und Zweiunddreißigsteln"""
    o = []; t = 0
    while t < L:
        r = L - t; z = schlag if schlag <= r else r
        if t % schlag == 0 and R.random() > .25 + dicht:
            w = [d for d in (192, 144, 96, 72, 48) if d <= r and (d % schlag == 0 or R.random() < .15)]
            if w: d = R.choice(w); o.append((d, 0)); t += d; continue
        if schlag == 72: m = R.choice([[24] * 3, [24] * 3, [48, 24], [36, 12, 24], [12] * 6, [24, 12, 12, 24], [24, 48]])
        else:
            m = R.choice([[48], [24, 24], [24, 24], [36, 12]] + ([[12] * 4] * (3 if dicht > .6 else 1) + [[24, 12, 12], [12, 12, 24], [12, 24, 12], [12, 36]] if dicht > .25 else []) + ([[6] * 8, [12, 12, 6, 6, 6, 6], [36, 6, 6]] if dicht > .75 else []))
            if R.random() < .1: m = R.choice([[(16, 3)] * 3, [(16, 3)] * 3, [(8, 3)] * 6, [(32, 3), (16, 3)]])
        s = sum(d[0] if isinstance(d, tuple) else d for d in m)
        if s > z: o += [(24, 0)] * (z // 24) + [(12, 0)] * (z % 24 // 12) + [(6, 0)] * (z % 12 // 6); t += z; continue
        o += [d if isinstance(d, tuple) else (d, 0) for d in m]; t += s
    return o
def linie(R, L, schlag, dicht, mitte, weit, a, sprung=1., pause=.08):
    """einstimmige Linie; a: letzter Ton oder None"""
    o = []; lauf = 0
    for d, t3 in rhythmus(R, L, schlag, dicht):
        if R.random() < pause and not t3: o.append(N(d)); continue
        if lauf == 0: lauf = R.randint(2, 9); ri = R.choice([-1, 1])
        lauf -= 1; a = mitte + R.randint(-3, 3) if a is None else a + (ri if R.random() < .72 else R.choice([-4, -3, -2, 0, 2, 3, 4, 7, -7]) * (R.random() < sprung) or ri)
        if a > mitte + weit: a -= R.randint(2, 7); ri = -1
        if a < mitte - weit: a += R.randint(2, 7); ri = 1
        o.append(N(d, [a], t3))
    return o, a
def griff(R, a, n, eng=False): return sorted({a + z for z in R.sample([0, 2, 4, 5, 7] if not eng else [0, 2, 4], min(n, 3 if eng else 5))} | {a})
def begleitung(R, L, schlag, muster, grund):
    """linke Hand am Klavier und ähnliches"""
    k = schlag; n = L // k; A = [grund, grund + 4, grund + 2, grund + 4]
    if muster == 'alberti': return [N(24, [A[i % 4]]) for i in range(L // 24)] if L % 24 == 0 else [N(L, [grund])]
    if muster == 'arpeggio': q = [grund, grund + 4, grund + 7, grund + 9, grund + 7, grund + 4]; e = 12 if k == 48 and R.random() < .5 else 24; return [N(e, [q[i % (6 if k == 72 else 4)]]) for i in range(L // e)]
    if muster == 'walzer' and n >= 2: return [N(k, [grund])] + [N(k, [grund + 4, grund + 6, grund + 9]) for _ in range(n - 1)] + ([N(L - n * k, [grund])] if L % k else [])
    if muster == 'oktaven': return [N(k, [grund, grund + 7]) for _ in range(n)] + ([N(L - n * k, [grund])] if L % k else [])
    if muster == 'stride': return [N(k, [grund, grund + 7] if i % 2 == 0 else [grund + 7, grund + 9, grund + 11]) for i in range(n)] + ([N(L - n * k, [grund])] if L % k else [])
    if muster == 'tremolo': return [N(12, [grund + 7 * (i % 2)]) for i in range(L // 12)]
    if L in TY: return [N(L, griff(R, grund, 3))]
    return [N(k, griff(R, grund, 2, True)) for _ in range(n)] + ([N(L - n * k, [grund])] if L % k else [])
def balken(V, schlag):
    """Balken schlagweise; Verovio nimmt aus MusicXML nur, was dasteht"""
    t = 0; g = []
    def zu():
        if len(g) > 1:
            for i, e in enumerate(g): e.balken = 'begin' if i == 0 else 'end' if i == len(g) - 1 else 'continue'
        g.clear()
    for e in V:
        if abs(t / schlag - round(t / schlag)) < 1e-6 or e.pause or e.d >= 48 or (e.t3 and e.d >= 32): zu()
        if not e.pause and (e.d < 48 and not (e.t3 and e.d >= 32)): g.append(e)
        t += e.d
    zu()
def verzieren(R, V, p):
    """p: Anteile für Bogen, Artikulation, Vorschlag, Fingersatz, Triller, Haltebogen"""
    auf = None
    for i, e in enumerate(V):
        if e.pause:
            continue
        if auf is None and R.random() < p.get('bogen', 0) and i + 1 < len(V) and not V[i + 1].pause: e.zus.append('<slur type="start" number="1"/>'); auf = i + R.randint(1, 7)
        elif auf is not None and (i >= auf or i == len(V) - 1 or V[i + 1].pause): e.zus.append('<slur type="stop" number="1"/>'); auf = None
        if R.random() < p.get('art', 0): e.zus.append('<articulations><' + R.choice(['staccato', 'staccato', 'staccato', 'accent', 'accent', 'tenuto', 'strong-accent']) + '/></articulations>')
        if R.random() < p.get('triller', 0): e.zus.append('<ornaments><' + R.choice(['trill-mark', 'mordent', 'inverted-mordent', 'turn']) + '/></ornaments>')
        if R.random() < p.get('finger', 0): e.zus.append(f'<technical><fingering>{R.randint(1, 5)}</fingering></technical>')
        if R.random() < p.get('fermate', 0): e.zus.append('<fermata/>')
        if R.random() < p.get('vor', 0): e.vor = [e.p[-1] + R.choice([1, -1, 2])] if R.random() < .7 else [e.p[-1] + 2, e.p[-1] + 1]
    if auf is not None: # Bogen offen geblieben: Anfang streichen
        for e in V: e.zus = [z for z in e.zus if 'slur type="start"' not in z] if not any('type="stop"' in z for f in V[V.index(e):] for z in f.zus) else e.zus
SILBEN = 'la der Tag und lie be Son ne geht auf Herz mein so still im Wald A men sanc tus love the way you are when I was oh yeah do re mi mon a mour vi ta che ro sa'.split()
def ton(R, p, fif, acc):
    st = 'CDEFGAB'[p % 7]; o = 'FCGDAEB'; ka = 1 if fif > 0 and st in o[:fif] else -1 if fif < 0 and st in o[::-1][:-fif] else 0; al = R.choice([1, -1, 0, 2, -2] if R.random() < .06 else [1, -1, 0]) if R.random() < acc else ka
    return f'<pitch><step>{st}</step>' + (f'<alter>{al}</alter>' if al else '') + f'<octave>{p // 7}</octave></pitch>', al, ka
def takt_xml(R, V, st, vo, fif, acc, hals, text, merk):
    o = []; sil = iter(()); n3 = 0
    for i, e in enumerate(V):
        d = e.d; ty, dt = TY.get(d * 3 // 2 if e.t3 else d, ('quarter', 0)); tm = '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' if e.t3 else ''; no = ''.join(e.zus)
        if e.t3: # Triolen: alle drei Achtel (48) eine Gruppe
            if n3 == 0: no += '<tuplet type="start"/>'
            n3 += d
            if n3 >= 48: no += '<tuplet type="stop"/>'; n3 = 0
        kopf = f'<voice>{vo}</voice>'
        if e.pause: o.append(f'<note><rest/><duration>{d}</duration>{kopf}<type>{ty}</type>{"<dot/>" * dt}{tm}<staff>{st}</staff>' + (f'<notations>{no}</notations>' if e.t3 and no else '') + '</note>'); continue
        for k, v in enumerate(e.vor): o.append(f'<note><grace{" slash=" + chr(34) + "yes" + chr(34) if len(e.vor) == 1 and R.random() < .6 else ""}/>{ton(R, v, fif, 0)[0]}{kopf}<type>{"eighth" if len(e.vor) == 1 else "16th"}</type><staff>{st}</staff>' + (f'<beam number="1">{"begin" if k == 0 else "end"}</beam>' if len(e.vor) == 2 else '') + '</note>')
        for k, v in enumerate(sorted(set(e.p))):
            t, al, ka = ton(R, v, fif, acc); vz = {1: 'sharp', -1: 'flat', 0: 'natural', 2: 'double-sharp', -2: 'flat-flat'}; w = merk.get(v, ka); z = f'<accidental>{vz[al]}</accidental>' if al != w else ''; merk[v] = al
            b = ''
            if e.balken and k == 0:
                q = (d * 3 // 2 if e.t3 else d); b = f'<beam number="1">{e.balken}</beam>'
                for s, lim in ((2, 18), (3, 9), (4, 4)):
                    if q > lim: break
                    nb = lambda j: 0 <= j < len(V) and V[j].balken and (V[j].d * 3 // 2 if V[j].t3 else V[j].d) <= lim; l = e.balken != 'begin' and nb(i - 1); r = e.balken != 'end' and nb(i + 1)
                    b += f'<beam number="{s}">{"continue" if l and r else "end" if l else "begin" if r else "backward hook" if e.balken != "begin" else "forward hook"}</beam>'
            o.append(f'<note>{"<chord/>" if k else ""}{t}<duration>{d}</duration>{kopf}<type>{ty}</type>{"<dot/>" * dt}{z}{tm}' + (f'<stem>{hals}</stem>' if hals else '') + f'<staff>{st}</staff>{b}' + (f'<notations>{no}</notations>' if no and k == 0 else '') + (f'<lyric number="1"><syllabic>{R.choice(["single", "single", "begin", "end"])}</syllabic><text>{R.choice(SILBEN)}</text></lyric>' if text and k == 0 else '') + '</note>')
    return ''.join(o)
AKK = ['', 'm', '7', 'maj7', 'm7', 'sus4', '6', '9', 'dim', 'm7b5', '7b9', 'add9', '13']
WORTE = dict(klavier=['dolce', 'legato', 'cresc.', 'dim.', 'rit.', 'a tempo', 'Allegro', 'Andante cantabile', 'poco a poco', 'Ped.', 'sempre stacc.', 'con fuoco'], lead=['Swing', 'Medium Swing', 'Ballad', 'Solo', 'Intro', 'Fine', 'D.C. al Fine', 'N.C.', 'Bossa Nova'], alt=['Allegro ma non troppo', 'Adagio', 'pizz.', 'arco', 'tutti', 'Solo', 'dol.', 'espress.', 'Tempo I.'])
def stueck(R, art):
    """-> MusicXML"""
    b, bt = R.choice([(4, 4), (4, 4), (3, 4), (2, 4), (6, 8), (3, 8), (2, 2), (9, 8), (12, 8), (5, 4)] if art not in ('anfang', 'lead', 'gesangbuch') else [(4, 4), (4, 4), (3, 4), (2, 4), (6, 8)]); L = 192 * b // bt; schlag = 72 if bt == 8 and b % 3 == 0 and b > 3 else 48 if bt == 4 or L % 48 == 0 else 24
    fif = R.choice([0, 0, 1, -1, 1, -1, 2, -2]) if art == 'anfang' else R.choice([0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]); acc = R.choice([.01, .06, .15]) if art not in ('anfang', 'gesangbuch') else .01; dicht = R.random(); T = []
    # Teile: (Name, [Schlüssel je Zeile], Funktion Takt -> [[Stimmen]] je Zeile, Text?, Akkordsymbole?, Zusätze)
    V = dict(bogen=.12, art=.08)
    if art in ('klavier', 'anfang', 'lied'):
        mu = R.choice(['alberti', 'arpeggio', 'walzer', 'oktaven', 'stride', 'tremolo', 'akkorde', 'akkorde', 'linie']); stil = R.choice(['melodie', 'melodie', 'akkorde', 'zwei', 'laeufe']); z = [None, None]
        if art == 'anfang': mu = R.choice(['akkorde', 'linie', 'walzer']); stil = 'melodie'; dicht *= .35
        beide = R.random() < .08 and art == 'klavier'
        def kl(m):
            if stil == 'akkorde': re = [[N(d, griff(R, 33 + R.randint(-3, 5), R.randint(2, 4)), t) if R.random() > .1 else N(d) for d, t in rhythmus(R, L, schlag, dicht * .7)]]
            elif stil == 'zwei': a, z[0] = linie(R, L, schlag, dicht, 37, 5, z[0]); c, _ = linie(R, L, schlag, .1, 30, 3, None, .4, 0); re = [a, c]
            else:
                a, z[0] = linie(R, L, schlag, 1. if stil == 'laeufe' else dicht, 35, 9 if art != 'anfang' else 4, z[0], .5); re = [a]
                if art == 'klavier' and R.random() < .3: [e.p.append(e.p[0] - R.choice([2, 5, 7])) for e in a if e.p and R.random() < .6]
            if mu == 'linie': li, z[1] = linie(R, L, schlag, dicht * .8, 29 if beide else 22, 6, z[1], .5); li = [li]
            else: li = [begleitung(R, L, schlag, mu, R.randint(24, 28) if beide else R.randint(15, 21))]
            return [re, li]
        if art == 'lied':
            s = [None]
            def ge(m):
                if m < 2: return [[[N(L)]]]
                a, s[0] = linie(R, L, schlag, dicht * .5, 34, 6, s[0], .4); return [[a]]
            T.append((R.choice(['Singstimme', 'Voice', 'Sopran', 'Tenor', '']), [R.choice(['G', 'G', 'G', 'G8', 'F'])], ge, True, False, dict(bogen=.04)))
        T.append((R.choice(['Klavier', 'Piano', '', 'Pianoforte']), ['G', 'G' if beide else 'F'], kl, False, False, dict(bogen=.1, art=.1, vor=.02, triller=.01, finger=R.choice([0, 0, .15, .4]) if art == 'klavier' else R.choice([0, .3, .7]))))
        if R.random() < .15 and art == 'klavier': T.append(('', ['G', 'F'], kl, False, False, V)) # vierhändig
    elif art == 'solo':
        s = R.choice(['G', 'G', 'G', 'F', 'C3', 'C4']); w = R.choice([6, 9, 12]); z = [None]; dicht = max(dicht, R.random()); sp = R.random(); dop = R.choice([0, 0, .15])
        def so(m):
            a, z[0] = linie(R, L, schlag, dicht, SCHL[s][3], w, z[0], sp)
            for e in a:
                if e.p and R.random() < dop: e.p.append(e.p[0] + R.choice([2, 4, 5]))
            return [[a]]
        T.append((R.choice(['', '', 'Flöte', 'Violine', 'Oboe', 'Trompete in B', 'Violoncello', 'Viola']), [s], so, False, False, dict(bogen=.22, art=.15, triller=.03, vor=.04, finger=R.choice([0, 0, .2]))))
    elif art == 'lead':
        z = [None]
        def le(m): a, z[0] = linie(R, L, schlag, dicht * .6, 34, 7, z[0], .8, .16); return [[a]]
        T.append(('', ['G'], le, R.random() < .5, True, dict(bogen=.04, art=.04)))
    elif art == 'gitarre':
        z = [None]; zw = R.random() < .7; tief = R.choice(['G8', 'G8', 'G'])
        def gi(m):
            a, z[0] = linie(R, L, schlag, max(.3, dicht), 37 if tief == 'G' else 30, 6, z[0], .9)
            if not zw: return [[a]]
            g = 28 if tief == 'G' else 21
            if R.random() < .5:
                for e in a:
                    if e.p and e.d >= 24 and R.random() < .3: e.p += [e.p[0] - 2, e.p[0] - 4]
            return [[a, [N(schlag * (L // schlag), [g + R.randint(0, 4)])] if schlag * (L // schlag) in TY and L % schlag == 0 else [N(schlag, [g + R.randint(0, 4)]) for _ in range(L // schlag)] + ([N(L % schlag)] if L % schlag else [])]]
        T.append((R.choice(['Gitarre', 'Guitar', '']), [tief], gi, False, R.random() < .3, dict(bogen=.06, art=.03, finger=R.choice([0, .2, .5]))))
    elif art in ('streicher', 'orchester'):
        I = [('Violine I', 'G'), ('Violine II', 'G'), ('Viola', 'C3'), ('Violoncello', 'F')] if art == 'streicher' else R.sample([('Flauti', 'G'), ('Oboi', 'G'), ('Clarinetti in B', 'G'), ('Fagotti', 'F'), ('Corni in F', 'G'), ('Trombe', 'G'), ('Tromboni', 'F'), ('Posaune', 'C4'), ('Timpani', 'F')], R.randint(3, 8)) + [('Violino I', 'G'), ('Violino II', 'G'), ('Viola', 'C3'), ('Violoncello', 'F'), ('Contrabbasso', 'F')]
        for n, s in I:
            z = [None]; ruht = R.choice([0, .15, .5, .75]) if art == 'orchester' else R.choice([0, .1]); eig = min(1, max(0, dicht + R.uniform(-.4, .3))); wied = R.random() < .3
            def ei(m, s=s, z=z, ruht=ruht, eig=eig, wied=wied):
                if R.random() < ruht: return [[[N(L)]]]
                a, z[0] = linie(R, L, schlag, eig, SCHL[s][3], 6, z[0], .6)
                if wied: [e.p.__setitem__(0, a[0].p[0]) for e in a if e.p and a[0].p]
                if art == 'orchester' and R.random() < .25: [e.p.append(e.p[0] + 2) for e in a if e.p]
                return [[a]]
            T.append((n, [s], ei, False, False, dict(bogen=.12, art=.08)))
    elif art == 'gesangbuch':
        z = [None, None]; zwei = R.random() < .5
        def gb(m):
            a, z[0] = linie(R, L, schlag, dicht * .4, 34, 5, z[0], .3, .03)
            if not zwei: return [[a]]
            c = [N(e.d, [e.p[0] - R.choice([2, 2, 3, 5])], e.t3) if e.p else N(e.d) for e in a]; f = [N(e.d, [e.p[0] - R.choice([9, 11, 12])], e.t3) if e.p else N(e.d) for e in a]; q = [N(e.d, [e.p[0] - 4], e.t3) if e.p else N(e.d) for e in f]; return [[a, c], [f, q]]
        T.append(('', ['G', 'F'] if zwei else ['G'], gb, True, R.random() < .3, dict(fermate=.05)))
    nt = dict(orchester=R.randint(6, 12), streicher=R.randint(12, 26), lied=R.randint(10, 22)).get(art, R.randint(14, 40)); jz = art == 'lead'; txt = R.random() < .6; wo = WORTE['lead' if jz else 'klavier' if art in ('klavier', 'anfang', 'lied') else 'alt']
    kopf = '<score-partwise version="3.1">' + (f'<work><work-title>{R.choice(["Sonatine", "Etüde Nr. 7", "Walzer", "Autumn Song", "Menuett", "Blues in F", "Romanze", "Lied ohne Worte", "Ouverture", "Tänze"])}</work-title></work><identification><creator type="composer">{R.choice(["C. Czerny", "Trad.", "M. Clementi", "F. Sor", "anon.", "Op. 12"])}</creator></identification>' if txt else '') + '<part-list>'
    if len(T) > 1: kopf += f'<part-group number="1" type="start"><group-symbol>{R.choice(["bracket", "bracket", "none"])}</group-symbol><group-barline>{R.choice(["yes", "no"])}</group-barline></part-group>'
    kopf += ''.join(f'<score-part id="P{i}"><part-name>{t[0]}</part-name></score-part>' for i, t in enumerate(T)) + ('<part-group number="1" type="stop"/>' if len(T) > 1 else '') + '</part-list>'; o = [kopf]
    wechsel = {m: R.randint(-5, 5) for m in range(4, nt) if R.random() < .03}; wdh = {m: R.choice(['auf', 'zu']) for m in range(1, nt) if R.random() < .06}; dyr = 0 if jz or art in ('anfang', 'gesangbuch', 'gitarre') and R.random() < .6 else R.choice([.05, .15, .3])
    for i, (_, S, f, text, akk, zu) in enumerate(T):
        o.append(f'<part id="P{i}">'); fi = fif; keil = False; schl = list(S)
        for m in range(nt):
            o.append(f'<measure number="{m + 1}">')
            if m == 0:
                sy = ' symbol="common"' if (b, bt) == (4, 4) and R.random() < .5 else ' symbol="cut"' if (b, bt) == (2, 2) else ''; o.append(f'<attributes><divisions>48</divisions><key><fifths>{fi}</fifths></key><time{sy}><beats>{b}</beats><beat-type>{bt}</beat-type></time>' + (f'<staves>{len(S)}</staves>' if len(S) > 1 else '') + ''.join(f'<clef number="{k + 1}"><sign>{SCHL[s][0]}</sign><line>{SCHL[s][1]}</line>{SCHL[s][2]}</clef>' for k, s in enumerate(S)) + '</attributes>')
            elif m in wechsel: fi = wechsel[m]; o.append(f'<attributes><key><fifths>{fi}</fifths></key></attributes>')
            if wdh.get(m) == 'auf': o.append('<barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward"/></barline>')
            ZZ = f(m)
            if len(S) == 2 and art == 'klavier' and m and R.random() < .06: # Schlüsselwechsel der linken Hand
                schl[1] = 'F' if schl[1] == 'G' else 'G'; o.append(f'<attributes><clef number="2"><sign>{SCHL[schl[1]][0]}</sign><line>{SCHL[schl[1]][1]}</line></clef></attributes>')
            if schl[-1] != S[-1]:
                for v in ZZ[1]:
                    for e in v: e.p = [q + (12 if S[1] == 'F' else -12) for q in e.p]
            if R.random() < dyr: o.append(f'<direction placement="{R.choice(["below", "below", "above"])}"><direction-type><dynamics><{R.choice(["p", "f", "mf", "mp", "pp", "ff", "sf", "sfz", "fp", "p", "f"])}/></dynamics></direction-type></direction>')
            if R.random() < .06: o.append(f'<direction placement="above"><direction-type><words{R.choice(["", " font-style=" + chr(34) + "italic" + chr(34)])}>{R.choice(wo)}</words></direction-type></direction>')
            if not keil and R.random() < dyr * .7: keil = R.choice(['crescendo', 'diminuendo']); o.append(f'<direction placement="below"><direction-type><wedge type="{keil}"/></direction-type></direction>'); wk = m + R.randint(0, 2)
            vo = 0; erst = True
            for k, stimmen in enumerate(ZZ):
                merk = {}
                for j, v in enumerate(stimmen):
                    vo = k * 4 + j + 1
                    if not erst: o.append(f'<backup><duration>{L}</duration></backup>')
                    erst = False
                    if len(v) == 1 and v[0].pause: o.append(f'<note><rest measure="yes"/><duration>{L}</duration><voice>{vo}</voice><staff>{k + 1}</staff></note>'); continue
                    balken(v, schlag); verzieren(R, v, zu if j == 0 else {})
                    if akk and k == 0 and j == 0: o.append(''.join(f'<harmony><root><root-step>{R.choice("CDEFGAB")}</root-step>' + (f'<root-alter>{R.choice([1, -1])}</root-alter>' if R.random() < .25 else '') + f'</root><kind text="{R.choice(AKK)}">major</kind><offset>{x}</offset></harmony>' for x in ([0] if R.random() < .6 else [0, L // 2])))
                    o.append(takt_xml(R, v, k + 1, vo, fi, acc, ('up' if j == 0 else 'down') if len(stimmen) > 1 else '', text and j == 0 and (k == 0), merk))
            if keil and m >= wk: o.append('<direction placement="below"><direction-type><wedge type="stop"/></direction-type></direction>'); keil = False
            if m == nt - 1: o.append('<barline location="right"><bar-style>light-heavy</bar-style></barline>')
            elif wdh.get(m) == 'zu': o.append('<barline location="right"><bar-style>light-heavy</bar-style><repeat direction="backward"/></barline>')
            o.append('</measure>')
        o.append('</part>')
    return ''.join(o) + '</score-partwise>'

# ---- Aussehen ----
def tauschen(svg, d, R, alt):
    """setzt die Zeichen einer anderen Schrift ein; „alt“: Pausen und C-Schlüssel früherer Zeiten"""
    a = {}
    if alt:
        B = schriften()['bravura']
        if R.random() < .5: a['E4E5'] = d.get('E4F2') or B['E4F2']
        if R.random() < .3: a['E05C'] = B['E060'] if R.random() < .6 else B['E061']
    def neu(m):
        q = a.get(m[2]) or d.get(m[2]); return f'{m[1]}{m[2]}{m[3]}{q}"' if q else m[0]
    # Vorzeichen in Akkordsymbolen sind Zeichen einer Notenschrift, die beim Malen fehlt: gedruckt steht dort ohnehin oft b und #
    svg = re.sub(r'<tspan font-family="[^"]*"[^>]*>([^<]*[\uE000-\uF8FF][^<]*)</tspan>', lambda m: '<tspan>' + re.sub('[\uE000-\uF8FF]', lambda c: {'\uea64': 'b', '\ue260': 'b', '\uea66': '#', '\ue262': '#'}.get(c[0], ''), m[1]) + '</tspan>', svg)
    return re.sub(r'(<path id=")(E[0-9A-F]{3})([^>]*? d=")[^"]*"', neu, svg)
def altdruck(im, R, nr, S):
    """alte Platten und Lettern: Farbe läuft zu oder bricht aus, Linien reißen"""
    from handseiten import feld
    h, w = im.shape; g = cv2.GaussianBlur(im.astype(np.float32) / 255, (0, 0), S * R.uniform(.05, .11)); t = .5 + R.uniform(-.03, .17) + feld(h, w, nr, S * R.uniform(.25, .6)) * R.uniform(.02, .12) + feld(h, w, nr, S * R.uniform(8, 40)) * R.uniform(0, .1); k = R.uniform(5, 18)
    return (255 / (1 + np.exp(-k * (g - t.clip(.12, .9))))).astype(np.uint8)
def eigene():
    o = []
    for f in glob.glob(os.path.join(NOTEN, '**', '*.*'), recursive=True) + glob.glob(os.path.join(HIER, 'arbeit', 'noten', '**', '*.*'), recursive=True):
        if re.search(r'\.(musicxml|xml|mxl|mei|krn|abc)$', f, re.I): o.append(f)
    return o
def folk():
    """Volksmusik in ABC: jede Melodie einzeln"""
    try: import music21; c = os.path.join(os.path.dirname(music21.__file__), 'corpus')
    except Exception: return []
    return [f for k in ('ryansMammoth', 'oneills1850', 'essenFolksong', 'airdsAirs', 'miscFolk', 'nottingham-dataset') for f in glob.glob(os.path.join(c, k, '*.abc'))]
def laden(t, f, R):
    if f.lower().endswith('.abc'):
        with open(f, encoding='utf-8', errors='ignore') as d: l = [x for x in re.split(r'(?m)^(?=X:)', d.read()) if x.startswith('X:') and len(x) > 120]
        # mehrere Lieder untereinander auf einer Seite gibt es bei Verovio nicht: eins auswählen
        if not l: return False
        t.setOptions(dict(inputFrom='abc')); return t.loadData(R.choice(l).strip() + '\n')
    t.setOptions(dict(inputFrom='auto')); return t.loadFile(f) if f.isascii() else (t.loadData(open(f, encoding='utf-8').read()) if not f.lower().endswith('.mxl') else t.loadZipDataBuffer(open(f, 'rb').read()))
def seite(R, nr, t, q, art=None, fremd=False):
    from handseiten import papier, verziehen
    F = schriften(); art = art or R.choices(list(ARTEN), list(ARTEN.values()))[0]; alt = R.random() < (.2 if art == 'lead' else .45); eig = q['eigene'] and not fremd and R.random() < .35
    n = FREMD if fremd else R.choice(JAZZ) if art == 'lead' and R.random() < .6 else R.choice([x for x in F if x != FREMD and (x not in JAZZ or (not alt and R.random() < .25))])
    o = sz.opts(R, R.choice(['Leland', 'Bravura', 'Leipzig'])); o.update(pageHeight=R.choice([2000, 2970, 2970]), adjustPageHeight=False, condense='none', inputFrom='auto', staffLineWidth=round(R.uniform(.07, .24), 3), stemWidth=round(R.uniform(.09, .32), 2), barLineWidth=round(R.uniform(.15, .45), 2), slurMidpointThickness=round(R.uniform(.3, .9), 2), slurEndpointThickness=round(R.uniform(.05, .2), 2), ledgerLineThickness=round(R.uniform(.12, .35), 2))
    if art == 'orchester': o.update(pageWidth=R.choice([2400, 2900, 3400]), pageHeight=R.choice([2970, 3800]), scale=R.choice([30, 36, 40]), spacingStaff=R.randint(5, 11))
    if art == 'anfang': o.update(scale=R.choice([50, 60, 70]), spacingLinear=round(R.uniform(.3, .45), 2))
    if art in ('klavier', 'solo', 'folk') and R.random() < .4: o.update(spacingLinear=round(R.uniform(.12, .2), 2), spacingNonLinear=round(R.uniform(.4, .55), 2)) # eng gesetzt
    t.resetOptions(); t.setOptions(o)
    if eig: ok = laden(t, R.choice(q['eigene']), R); art = 'eigene'
    elif art == 'folk' and q['folk']: ok = laden(t, R.choice(q['folk']), R)
    else: ok = t.loadData(stueck(R, art if art != 'folk' else 'solo'))
    m = t.getPageCount() if ok else 0
    for pg in R.sample(range(1, m + 1), min(m, 2)):
        svg = tauschen(t.renderToSVG(pg), F[n], R, alt); pts, lines, sp = sz.label(svg, t)
        if len(pts) < 25 or sp <= 0: continue
        S = R.uniform(9, 13); z = S / sp; im = sz.png(svg, z)
        if im.size > 9e6: continue
        P = np.float32([[a, x * z, y * z] for a, x, y in pts]); L = np.float32([[l[0]] + [v * z for v in l[1:]] for l in lines]).reshape(-1, 5)
        if alt or R.random() < .15: im = altdruck(im, R, nr, S)
        if alt: im, P, L = verziehen(im, P, L, R, nr, S * .35); im = papier(im, R, nr, True, S) # Bögen und Zeilen nicht ganz gerade
        yield dict(img=im, pts=P, lines=L, s=S, art=art, alt=np.int8(alt))
def arbeiter(out, seed, puls, stop, was=None):
    """was: (Art, fremde Schrift) für die Prüfseiten, sonst alles gemischt"""
    try: import signal; signal.signal(signal.SIGINT, signal.SIG_IGN)
    except Exception: pass
    cv2.setNumThreads(1); R = random.Random(seed); nr = np.random.RandomState(seed % 2**32); t = sz.tk(); q = dict(eigene=[] if was else eigene(), folk=folk()); k = 0
    if q['folk']: q['folk'] = [f for i, f in enumerate(sorted(q['folk'])) if (i % 10 == 0) == bool(was)] # jede zehnte Datei nur zum Prüfen
    while not stop.value:
        puls.value = time.time()
        try:
            for d in seite(R, nr, t, q, *(was or ())):
                f = os.path.join(out, f'{seed}_{k:05d}'); np.savez_compressed(f + '.tmp.npz', **d); os.replace(f + '.tmp.npz', f + '.npz'); k += 1
        except Exception: pass # einzelne Stücke, die Verovio nicht setzen kann
def erzeugen(out, n, prozesse, seed=None, was=None): return sz.erzeugen(out, n, prozesse, seed, was, arbeiter)
NAMEN = dict(klavier='Klavier', solo='einzelnes Instrument', lead='Leadsheet, Jazz', gitarre='Gitarre', lied='Lied mit Klavier', streicher='Streichquartett', orchester='Orchester', anfang='Anfängerheft', gesangbuch='Gesangbuch', folk='Volksmusik', fremd='nie gelernte Notenschrift', bisher='bisherige Übungsseiten')
def pruefseiten(ort, n, prozesse):
    """je Art eigene Seiten, die nie gelernt werden -> [(Kennung, Ordner)]"""
    o = []
    for i, k in enumerate([*ARTEN, 'fremd', 'bisher']):
        d = os.path.join(ort, k); o.append((k, d))
        if k == 'bisher': sz.erzeugen(d, 2 * n, prozesse, 990000000)
        else: erzeugen(d, n, prozesse, 970000000 + i * 1000, (None, True) if k == 'fremd' else (k,))
    return o
