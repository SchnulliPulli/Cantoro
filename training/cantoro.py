"""Cantoro: die Notenerkennung auf dem eigenen Rechner weiter trainieren. Start über start.bat / start.sh, Anleitung in README.md."""
import argparse, base64, glob, json, os, random, shutil, subprocess, sys, time

HIER = os.path.dirname(os.path.abspath(__file__)); START = os.path.join(HIER, 'start.pt')
def ordner(name):
    """der Probelauf bekommt eigene Ordner, damit er das richtige Training nicht stört"""
    global A, GRUND, FEIN, NACH, ERG
    A = os.path.join(HIER, 'arbeit' + name); GRUND, FEIN, NACH = P('grund.pt'), P('fein.pt'), P('nach.pt'); ERG = os.path.join(HIER, 'ergebnis' + name)
def P(*x): return os.path.join(A, *x)
ordner('')
def zahl(d): return sum(1 for f in os.listdir(d) if f.endswith('.npz') and '.tmp' not in f) if os.path.isdir(d) else 0
def prozesse(): return max(1, min(10, (os.cpu_count() or 4) - 2))
def wach(an=True):
    """Windows soll beim Training nicht in den Ruhezustand gehen"""
    if os.name == 'nt':
        import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000001 if an else 0x80000000)

def einrichten(a):
    pip = [sys.executable, '-m', 'pip', 'install', '--upgrade']
    subprocess.check_call(pip + ['pip']); subprocess.check_call(pip + ['numpy', 'opencv-python-headless', 'verovio', 'resvg-py', 'pypdfium2', 'music21'])
    pruef = lambda: subprocess.run([sys.executable, '-c', 'import torch,sys;x=torch.zeros(1,device="cuda");print(torch.__version__,torch.cuda.get_device_name(0));sys.exit(0)'], capture_output=True, text=True)
    r = pruef()
    if r.returncode:
        for q in ([] if os.name == 'nt' else [None]) + ['cu128', 'cu126']:
            print('PyTorch laden', q or '', '(mehrere GB)')
            if subprocess.run(pip + ['--force-reinstall', 'torch'] + (['--index-url', 'https://download.pytorch.org/whl/' + q] if q else [])).returncode == 0 and (r := pruef()).returncode == 0: break
    if r.returncode: print('\nPyTorch findet keine NVIDIA-Karte. Bitte den aktuellen NVIDIA-Treiber installieren und „Einrichten“ noch einmal starten.\n' + r.stderr[-400:]); return
    print('\nBereit:', r.stdout.strip())

def seiten(a):
    from seiten import erzeugen
    erzeugen(P('pruef'), 60, min(4, prozesse()), 990000000); erzeugen(P('seiten'), a.seiten, prozesse()); print('Seiten fertig.')
def grund(a):
    if zahl(P('seiten')) < 500: seiten(a)
    from lernen import training, export
    training(START, GRUND, [(P('seiten'), 1)], a.stunden, a.lr, prozesse(), P('pruef'), a.geraet, a.stapel); export(GRUND, P('neu'))
def scans(a):
    import cv2, numpy as np, werkstatt as w
    from lernen import geraet, laden
    from scans import lehren
    S = w.seiten(A)
    if not S: sys.exit(f'Im Ordner {w.SCANS} liegen noch keine PDFs oder Bilder.')
    S = [s for s in S if not s[3]]; random.Random(1).shuffle(S); je = {}
    S = [s for s in S if je.setdefault(s[1], []).append(1) or len(je[s[1]]) <= a.jedatei][:a.scanseiten] # dicke Bände sollen nicht alles bestimmen
    quelle = GRUND if os.path.exists(GRUND) else START
    if quelle == GRUND and not os.path.exists(P('neu', 'model.bin')): from lernen import export; export(GRUND, P('neu'))
    neu = P('neu') if quelle == GRUND else None; m = 'neu' if neu else 'alt'; os.makedirs(P('gelesen'), exist_ok=True); os.makedirs(P('scans'), exist_ok=True)
    auf = [dict(id=i, seiten=[(p, n)], modelle=[m], bild=True) for i, p, n, _ in S if not os.path.exists(P('gelesen', i + '.json'))]
    dev = geraet(a.geraet); net = laden(quelle, dev).eval(); print(f'{len(S)} Seiten zum Lernen, davon noch {len(auf)} zu lesen.')
    def fertig(i, _, d):
        b = d.pop('png', None); r = dict(d, benutzt=False)
        # halb misslungene Seiten taugen nicht als Vorbild
        if b and d['takte'] >= 4 and d['ok'] / d['takte'] >= .6:
            t = lehren(net, cv2.imdecode(np.frombuffer(base64.b64decode(b), np.uint8), 0), d['S'], d['gut'], d['schlecht'], dev)
            if t: np.savez_compressed(P('scans', i + '.npz'), **t); r['benutzt'] = True
        with open(P('gelesen', i + '.json'), 'w') as f: json.dump(r, f)
    w.laufen(auf, neu or w.APP, fertig, not a.kein_browser); G = [json.load(open(f)) for f in glob.glob(P('gelesen', '*.json'))]; t = sum(g.get('takte', 0) for g in G)
    print(f"Gelesen: {len(G)} Seiten, {t} Takte, davon gehen {100 * sum(g.get('geht', 0) for g in G) / max(1, t):.0f} % auf. Zum Lernen geeignet: {zahl(P('scans'))} Seiten.")
def paare(a):
    """in der App berichtigte Takte: die Lösung ist sicher"""
    import paare as q
    from lernen import geraet, laden
    D = q.laden()
    if not D: print('Ordner „paare“ ist leer, das Training mit berichtigten Takten entfällt.'); return 0
    dev = geraet(a.geraet); return q.blaetter(laden(GRUND if os.path.exists(GRUND) else START, dev).eval(), D, P('paare'), dev)
def fein(a):
    import paare as q
    n = zahl(P('scans')); k = len(q.laden()) if zahl(P('paare')) else 0
    if n < 10 and k < 30: sys.exit('Zu wenige brauchbare Scans (mindestens 10 Seiten) oder berichtigte Takte (mindestens 30).')
    from lernen import training, export
    # künstliche Seiten bleiben in der Überzahl, damit das Netz eigene Lesefehler nicht verstärkt
    training(GRUND if os.path.exists(GRUND) else START, FEIN, [(P('seiten'), 1), (P('scans'), min(.5, n / 200)), (P('paare'), min(.3, k / 1000))], a.stunden, a.lr * .4, prozesse(), P('pruef'), a.geraet, a.stapel); export(FEIN, P('neu'))
def nach(a):
    """das zweite, kleine Netz: beginnt von vorn, deshalb erst nach dem ersten und nur, wenn genug Zeit ist"""
    import nachlesen as z
    from seiten import erzeugen
    erzeugen(P('pruef2'), 60, min(4, prozesse()), 990500000, gross=True); erzeugen(P('seiten2'), a.seiten // 3, prozesse(), gross=True)
    z.lernen(P('seiten2'), P('pruef2'), NACH, a.stunden * .3, B=128, helfer=prozesse(), dev=a.geraet or 'cuda'); z.export(NACH, P('neu')); open(NACH + '.fertig', 'w').close()
def vergleich(a):
    import werkstatt as w
    q = q_ = FEIN if os.path.exists(FEIN) else GRUND
    if not os.path.exists(q): sys.exit('Es gibt noch kein neues Netz.')
    from lernen import export; export(q, P('neu'))
    auf = []
    for x in sorted(glob.glob(os.path.join(w.TEST, '**', '*.musicxml'), recursive=True)):
        b = x[:-9]; da = lambda *n: [b + k for k in n if os.path.exists(b + k)]
        for s in (da('_c.png', '_c2.png'), da('_p.jpg', '_p2.jpg'), da('.png', '.jpg', '.pdf')[:1]):
            if s and s[0].endswith('.pdf'): import pypdfium2; s = [(s[0], i) for i in range(len(pypdfium2.PdfDocument(s[0])))]
            else: s = [(f, 0) for f in s]
            if s: auf.append(dict(id=f'test{len(auf)}', seiten=s, xml=x, modelle=['alt', 'neu'], art='test'))
    S = [s for s in w.seiten(A) if s[3]] if os.path.isdir(w.SCANS) else []; random.Random(2).shuffle(S)
    auf += [dict(id=i, seiten=[(p, n)], modelle=['alt', 'neu'], art='scan') for i, p, n, _ in S[:a.pruefseiten]]
    R = {}; w.laufen(auf, P('neu'), lambda i, m, d: R.__setitem__((i, m), d), not a.kein_browser); Z = []
    def sag(s): Z.append(s); print(s)
    T = [q for q in auf if q['art'] == 'test']; C = [q for q in auf if q['art'] == 'scan']; mittel = lambda l: 100 * sum(l) / max(1, len(l)); plus = []; sag('\nVergleich ' + time.strftime('%d.%m.%Y %H:%M'))
    if T:
        for k, name in (('ton', 'Töne richtig'), ('wert', 'Töne mit Notenwert richtig')):
            x, y = (mittel([R.get((q['id'], m), {}).get(k, 0) for q in T]) for m in ('alt', 'neu')); plus.append(y - x); sag(f'Testseiten mit Lösung ({len(T)}) · {name}: alt {x:.1f} %, neu {y:.1f} %')
    # Seiten ohne Noten zählen nicht; Bezug ist die größere Taktzahl, damit übersehene Takte als Fehler gelten
    C = [q for q in C if max(R.get((q['id'], m), {}).get('takte', 0) for m in ('alt', 'neu')) >= 4]
    if C:
        g = sum(max(R.get((q['id'], m), {}).get('takte', 0) for m in ('alt', 'neu')) for q in C); x, y = (100 * sum(R.get((q['id'], m), {}).get('geht', 0) for q in C) / g for m in ('alt', 'neu')); plus.append(y - x)
        sag(f'Deine zurückgehaltenen Scans ({len(C)} Seiten, {g} Takte) · Takte, die aufgehen: alt {x:.1f} %, neu {y:.1f} %')
        # welche Seiten sich am stärksten verändert haben
        D = sorted(((R.get((q['id'], 'neu'), {}).get('geht', 0) - R.get((q['id'], 'alt'), {}).get('geht', 0), q) for q in C), key=lambda z: z[0])
        for d, q in D[:3] + D[3:][-3:]:
            if d: sag(f"  {d:+d} Takte: {os.path.basename(q['seiten'][0][0])}, Seite {q['seiten'][0][1] + 1}")
        if g < 300: plus.pop(); sag('  Das sind zu wenige Takte für ein Urteil, sie zählen im Ergebnis nicht mit. Lege mehr Scans dazu.')
    for q in T: sag(f"  {os.path.basename(q['seiten'][0][0]):24s} Töne {100 * R.get((q['id'], 'alt'), {}).get('ton', 0):5.1f} -> {100 * R.get((q['id'], 'neu'), {}).get('ton', 0):5.1f} · mit Wert {100 * R.get((q['id'], 'alt'), {}).get('wert', 0):5.1f} -> {100 * R.get((q['id'], 'neu'), {}).get('wert', 0):5.1f} · Takte gehen auf {R.get((q['id'], 'alt'), {}).get('geht', 0)} -> {R.get((q['id'], 'neu'), {}).get('geht', 0)}")
    import paare as pa; D = pa.laden()
    if any(pa.pruef(k, D[k][0]) for k in D): # berichtigte Takte, die nie gelernt wurden: die Lösung ist bekannt
        from lernen import geraet, laden
        dev = geraet(a.geraet); x, y = (pa.messen(laden(f, dev).eval(), D, dev) for f in (START, q_)); u, v = (100 * m['gut'] / max(1, m['noten']) for m in (x, y))
        sag(f"Berichtigte Takte ({x['takte']} zurückgehalten, {x['noten']} Noten) · Noten mit Wert gesehen: alt {u:.1f} %, neu {v:.1f} % · erfunden: alt {x['zuviel']}, neu {y['zuviel']}")
        if x['noten'] >= 100: plus.append(v - u)
    if not plus: sys.exit('Zu wenige Testseiten für einen Vergleich.')
    gut = min(plus) > -.5 and max(plus) > .5; sag('Ergebnis: ' + ('Das neue Netz ist besser.' if gut else 'Noch keine klare Verbesserung. Das alte Netz behalten oder länger trainieren.'))
    os.makedirs(ERG, exist_ok=True); [shutil.copy(P('neu', f), ERG) for f in ('model.bin', 'model.json', 'nach.bin', 'nach.json') if os.path.exists(P('neu', f))]
    with open(os.path.join(ERG, 'bericht.txt'), 'a', encoding='utf-8') as f: f.write('\n'.join(Z) + '\n')
    print(f'\nNetz und Bericht liegen in {ERG}')
def alles(a):
    """macht dort weiter, wo etwas fehlt"""
    import werkstatt as w; std = a.stunden
    if zahl(P('seiten')) < a.seiten or not zahl(P('pruef')): seiten(a)
    if not os.path.exists(GRUND) or os.path.exists(GRUND + '.stand'): grund(a)
    if w.seiten(A): scans(a)
    else: print('Ordner „scans“ ist leer, das Training mit eigenen Scans entfällt.')
    import paare as q; paare(a)
    if (zahl(P('scans')) >= 10 or len(q.laden()) >= 30) and (not os.path.exists(FEIN) or os.path.exists(FEIN + '.stand')): a.stunden = a.stunden / 2; fein(a)
    if not os.path.exists(NACH + '.fertig'): a.stunden = std; nach(a)
    vergleich(a)

BEF = dict(einrichten=einrichten, seiten=seiten, grund=grund, scans=scans, paare=paare, fein=fein, nach=nach, vergleich=vergleich, alles=alles)
def main():
    p = argparse.ArgumentParser(description=__doc__); p.add_argument('befehl', nargs='?', choices=BEF); f = p.add_argument
    f('--stunden', type=float, default=8, help='Dauer des Grundtrainings, das Feintraining dauert halb so lang'); f('--seiten', type=int, default=8000, help='künstliche Seiten'); f('--scanseiten', type=int, default=1600, help='höchstens so viele Scanseiten lesen'); f('--jedatei', type=int, default=12, help='höchstens so viele Seiten aus einer Datei')
    f('--ohne-ki', action='store_true', help='Takte weglassen, die eine KI gelesen hat')
    f('--pruefseiten', type=int, default=60); f('--lr', type=float, default=6e-4); f('--stapel', type=int, help='Ausschnitte je Schritt, sonst nach Speicher der Karte'); f('--geraet', help='cuda oder cpu'); f('--kein-browser', action='store_true'); a = p.parse_args()
    if not a.befehl:
        print(f"""
Cantoro · Notenerkennung trainieren
  künstliche Seiten: {zahl(P('seiten'))} · brauchbare Scans: {zahl(P('scans'))} · Grundtraining: {'fertig' if os.path.exists(GRUND) and not os.path.exists(GRUND + '.stand') else 'offen'} · mit Scans: {'fertig' if os.path.exists(FEIN) and not os.path.exists(FEIN + '.stand') else 'offen'}

  1  Einrichten (einmal, lädt mehrere GB)
  2  Alles nacheinander trainieren und vergleichen
  3  Kurzer Probelauf (etwa eine halbe Stunde Training, zum Testen)
  4  Nur alt und neu vergleichen
  5  Neu gescannte Noten dazunehmen und weiter trainieren
  0  Ende""")
        w = input('Auswahl: ').strip()
        if w == '3': a.stunden = .35; a.seiten = 600; a.scanseiten = 60; a.pruefseiten = 15; ordner('_probe')
        if w == '5': # das bisher beste Netz ist der neue Ausgangspunkt und liest alle Scans noch einmal, jetzt besser
            if os.path.exists(FEIN):
                os.replace(FEIN, GRUND); from lernen import export; export(GRUND, P('neu'))
                for x in ('gelesen', 'scans'): shutil.rmtree(P(x), ignore_errors=True)
            if os.path.exists(FEIN + '.stand'): os.remove(FEIN + '.stand')
        a.befehl = {'1': 'einrichten', '2': 'alles', '3': 'alles', '4': 'vergleich', '5': 'alles'}.get(w)
        if not a.befehl: return
    wach()
    try: BEF[a.befehl](a)
    except KeyboardInterrupt: print('\nAngehalten. Beim nächsten Start geht es weiter.')
    except ModuleNotFoundError as e: print(f'Es fehlt etwas ({e.name}). Bitte zuerst „1 Einrichten“ wählen.')
    finally: wach(False)
if __name__ == '__main__': main()
