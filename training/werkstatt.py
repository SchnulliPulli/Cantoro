"""Kleiner Server nur für diesen Rechner: Im Browser liest die App selbst die Seiten, einmal mit dem alten, einmal mit dem neuen Netz."""
import hashlib, json, os, re, shutil, subprocess, threading, time, webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import cv2, numpy as np

HIER = os.path.dirname(os.path.abspath(__file__)); ARBEIT = os.path.join(HIER, 'arbeit'); SCANS = os.path.join(HIER, 'scans'); TEST = os.path.join(HIER, 'testseiten')
APP = os.path.join(HIER, 'app') if os.path.isdir(os.path.join(HIER, 'app', 'js')) else os.path.dirname(HIER)
BILD = re.compile(r'\.(png|jpe?g|tiff?|bmp|webp)$', re.I); schloss = threading.Lock()

def lesen(f):
    try: return np.fromfile(f, np.uint8) # auch Pfade mit Umlauten unter Windows
    except OSError: return np.zeros(0, np.uint8)
def bild(f, n):
    if not f.lower().endswith('.pdf'): g = cv2.imdecode(lesen(f), 0)
    else:
        import pypdfium2 as pdfium
        with schloss: # pdfium verträgt keine gleichzeitigen Aufrufe
            d = pdfium.PdfDocument(f)
            try: s = d[n]; g = np.array(s.render(scale=min(240 / 72, 3000 / max(1, s.get_width())), grayscale=True).to_numpy()).copy()
            finally: d.close()
        if g.ndim == 3: g = g[..., 0]
    if g is not None and g.shape[1] > 3200: g = cv2.resize(g, None, fx=3200 / g.shape[1], fy=3200 / g.shape[1], interpolation=cv2.INTER_AREA)
    return g
def quellen():
    """scans selbst und die Ordner, die in scans/ordner.txt stehen (einer je Zeile). Zeilen in scans/ohne.txt sind Muster für
    Dateien, die nie benutzt werden, etwa die Stücke aus dem Test mit echten Scans."""
    zeilen = lambda n: [z.strip() for z in open(os.path.join(SCANS, n), encoding='utf-8-sig') if z.strip()] if os.path.exists(os.path.join(SCANS, n)) else []
    ohne = zeilen('ohne.txt'); return [(SCANS, '')] + [(o, os.path.basename(o.rstrip('/\\')) + '/') for o in zeilen('ordner.txt')], re.compile('|'.join(ohne), re.I) if ohne else None
def seiten(arbeit=ARBEIT):
    """alle Seiten im Ordner scans: [(Kennung, Datei, Nummer, ist Prüfseite)]. Etwa jede achte Datei wird zurückgehalten und
    nie zum Lernen benutzt. Die Aufteilung bleibt gemerkt, auch wenn neue Dateien dazukommen."""
    import pypdfium2 as pdfium
    D = []; merk = os.path.join(arbeit, 'aufteilung.json'); T = json.load(open(merk, encoding='utf-8')) if os.path.exists(merk) else {}; h = lambda x: int(hashlib.sha1(x.encode()).hexdigest()[:8], 16) % 8 == 0
    O, ohne = quellen(); groesse = set()
    for wurzel, vor, r, fs in ((w, v, r, fs) for w, v in O for r, _, fs in os.walk(w)):
        for f in sorted(fs):
            p = os.path.join(r, f); rel = vor + os.path.relpath(p, wurzel).replace('\\', '/')
            if ohne and ohne.search(rel): continue
            if f.lower().endswith('.pdf') or BILD.search(f): # dieselbe Datei an zwei Stellen nur einmal
                g = os.path.getsize(p)
                if g in groesse: continue
                groesse.add(g)
            if f.lower().endswith('.pdf'):
                try: d = pdfium.PdfDocument(p); n = len(d); d.close()
                except Exception as e: print('  nicht lesbar:', rel, str(e)[:80]); continue
            elif BILD.search(f): n = 1
            else: continue
            D.append((rel, p, n))
    for rel, _, _ in D: T.setdefault(rel, h(rel))
    if D and not any(T[rel] for rel, _, _ in D): # wenige Dateien: einzelne Seiten zurückhalten
        for rel, _, n in D:
            if n >= 8: T[rel] = 'seiten'
        if not any(T[rel] for rel, _, _ in D) and len(D) > 4: T[D[-1][0]] = True
    os.makedirs(arbeit, exist_ok=True); json.dump(T, open(merk, 'w', encoding='utf-8'), ensure_ascii=False)
    return [(hashlib.sha1(f'{rel}#{i}'.encode()).hexdigest()[:16], p, i, i % 8 == 3 if T[rel] == 'seiten' else bool(T[rel])) for rel, p, n in D for i in range(n)]

def laufen(auftraege, neu, fertig, oeffnen=True, port=8791):
    """auftraege: [{id, seiten: [(Datei, Nummer)], xml: Datei|None, modelle: [..], bild: bool}]; fertig(id, modell, ergebnis) je Seite"""
    A = {a['id']: a for a in auftraege}; offen = {(a['id'], m) for a in auftraege for m in a['modelle']}; ende = threading.Event(); gesehen = [0.]
    class Server(ThreadingHTTPServer): request_queue_size = 256; daemon_threads = True # mehrere Seiten laden viele Dateien zugleich
    class H(SimpleHTTPRequestHandler):
        extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json'} # Windows liefert .js sonst oft falsch aus
        def __init__(s, *a, **k): super().__init__(*a, directory=APP, **k)
        def log_message(s, *a): pass
        def aus(s, b, typ='application/json', code=200): s.send_response(code); s.send_header('Content-Type', typ); s.send_header('Cache-Control', 'no-store'); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
        def translate_path(s, path):
            path = path.split('?')[0]; m = re.match(r'/(alt|neu)(/.*)', path)
            if not m: return os.path.join(APP, 'gibt-es-nicht')
            if m[1] == 'neu' and m[2].startswith('/vendor/omr/') and os.path.exists(os.path.join(neu, os.path.basename(m[2]))): return os.path.join(neu, os.path.basename(m[2])) # das zweite Netz fehlt anfangs, dann gilt das alte
            return super().translate_path(m[2])
        def end_headers(s): s.send_header('Cache-Control', 'no-cache'); super().end_headers()
        def do_GET(s):
            gesehen[0] = time.time(); p = s.path.split('?')[0]
            if p == '/': return s.aus(open(os.path.join(HIER, 'werkstatt.html'), 'rb').read(), 'text/html; charset=utf-8')
            if p == '/auftrag.json': return s.aus(json.dumps([dict(id=a['id'], n=len(a['seiten']), xml=bool(a.get('xml')), bild=bool(a.get('bild')), modelle=[m for m in a['modelle'] if (a['id'], m) in offen]) for a in auftraege]).encode())
            m = re.match(r'/(bild|xml)/([\w.-]+)/(\d+)$', p)
            if m and m[2] in A:
                a = A[m[2]]
                if m[1] == 'xml': return s.aus(open(a['xml'], 'rb').read(), 'text/xml')
                try: g = bild(*a['seiten'][int(m[3])])
                except Exception: g = None
                return s.aus(cv2.imencode('.png', g, [cv2.IMWRITE_PNG_COMPRESSION, 1])[1].tobytes(), 'image/png') if g is not None else s.aus(b'', 'text/plain', 404)
            super().do_GET()
        def do_POST(s):
            gesehen[0] = time.time()
            if s.headers.get('Origin') not in (None, f'http://127.0.0.1:{port}'): return s.aus(b'{}', code=403)
            d = json.loads(s.rfile.read(int(s.headers['Content-Length']))); k = (d.get('id'), d.get('modell'))
            with schloss:
                if k in offen:
                    try: fertig(k[0], k[1], d)
                    finally: offen.discard(k)
            s.aus(json.dumps(dict(offen=len(offen))).encode())
            if not offen: threading.Timer(1.5, ende.set).start()
    if not offen: return
    for port in range(port, port + 20):
        try: sv = Server(('127.0.0.1', port), H); break
        except OSError: continue
    threading.Thread(target=sv.serve_forever, daemon=True).start(); url = f'http://127.0.0.1:{port}/'
    print(f'{len(offen)} Lesevorgänge laufen jetzt im Browser: {url}\nDas Fenster bitte sichtbar offen lassen, bis es fertig meldet.', flush=True)
    # unsichtbar auf der NVIDIA-Karte, wenn der Scan-Test eingerichtet ist, sonst im normalen Browser
    leser = None; starten = lambda: subprocess.Popen(['node', os.path.join(HIER, 'leser.mjs'), url, '3'])
    def weg(): # Chrome hängt an node und muss mit beendet werden
        if leser and leser.poll() is None: subprocess.run(['taskkill', '/T', '/F', '/PID', str(leser.pid)], capture_output=True) if os.name == 'nt' else leser.kill()
    if oeffnen and shutil.which('node') and os.path.isdir(os.path.join(HIER, '..', 'tests', 'scan', 'node_modules', 'playwright-core')): leser = starten()
    elif oeffnen: webbrowser.open(url)
    ges = len(offen); t = time.time(); gesehen[0] = t; stand = ges; versuche = 0
    try:
        while not ende.wait(1):
            if leser and offen and (leser.poll() is not None or time.time() - gesehen[0] > 240): # abgestürzt oder hängt: neu starten
                versuche = versuche + 1 if len(offen) == stand else 1; stand = len(offen); weg()
                if ges == stand and versuche > 3: print('Chrome ließ sich nicht unsichtbar starten, bitte das Browserfenster offen lassen.', flush=True); leser = None; webbrowser.open(url); continue
                if versuche > 2: # immer dieselbe Seite: überspringen
                    with schloss:
                        for i in range(3):
                            k = next(((a['id'], m) for a in auftraege[i::3] for m in a['modelle'] if (a['id'], m) in offen), None)
                            if k: fertig(k[0], k[1], dict(id=k[0], modell=k[1], fehler='Absturz')); offen.discard(k)
                    versuche = 0; stand = len(offen)
                    if not offen: break
                print(f'  Leser startet neu, noch {len(offen)} offen', flush=True); gesehen[0] = time.time(); leser = starten()
            if time.time() - t > 30: t = time.time(); print(f'  {ges - len(offen)}/{ges}' + ('  – der Browser meldet sich nicht, bitte die Adresse oben öffnen' if t - gesehen[0] > 120 else ''), flush=True)
    finally:
        try: leser and leser.wait(15)
        except subprocess.TimeoutExpired: pass
        weg(); sv.shutdown(); sv.server_close()
