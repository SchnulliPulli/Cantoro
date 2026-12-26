"""Holt die in der App berichtigten Takte von Cloudflare ab (siehe cloudflare/README.md) und legt sie in den Ordner paare.

    python holen.py https://cantoro-paare.NAME.workers.dev [--loeschen]

Der Schlüssel wird abgefragt oder steht in der Umgebungsvariable CANTORO_SCHLUESSEL. Jedes Bild wird hier noch einmal gelesen und neu
geschrieben; was kein lesbares Notenbild ist, fällt weg. --loeschen entfernt bei Cloudflare, was sicher gespeichert ist."""
import base64, datetime, getpass, io, json, os, re, sys, urllib.parse, urllib.request, zipfile
import cv2, numpy as np

HIER = os.path.dirname(os.path.abspath(__file__)); ORT = os.path.join(HIER, 'paare')

def frage(ziel, pfad, key, art='GET'):
    r = urllib.request.Request(ziel + pfad, method=art, headers={'Authorization': 'Bearer ' + key, 'User-Agent': 'cantoro-training'})
    with urllib.request.urlopen(r, timeout=60) as a: return json.loads(a.read(30_000_000))
def bild(t):
    g = cv2.imdecode(np.frombuffer(base64.b64decode(t, validate=True), np.uint8), cv2.IMREAD_GRAYSCALE)
    return None if g is None or min(g.shape) < 20 or max(g.shape) > 6000 else g
def packen(pakete, wohin):
    """alle Paare in eine Datei wie aus der App; die neueste Fassung eines Taktes gilt"""
    D, weg = {}, 0
    for j in pakete:
        if j.get('format') != 'cantoro-paare': continue
        for r in j.get('paare', []):
            try: g = bild(r['png']); gut = g is not None and re.fullmatch(r'[a-f0-9]{24}', r['id'])
            except (KeyError, TypeError, ValueError, cv2.error): gut = False
            if not gut: weg += 1; continue
            if r['id'] not in D or D[r['id']][0]['at'] < r['at']: D[r['id']] = ({k: v for k, v in r.items() if k != 'png'}, g)
    if D:
        with zipfile.ZipFile(wohin + '.neu', 'w', zipfile.ZIP_DEFLATED) as z:
            z.writestr('paare.json', json.dumps({'format': 'cantoro-paare', 'v': 1, 'paare': [{**r, 'bild': f'bilder/{k}.png'} for k, (r, _) in D.items()]}))
            for k, (_, g) in D.items(): z.writestr(f'bilder/{k}.png', cv2.imencode('.png', g)[1].tobytes())
        os.replace(wohin + '.neu', wohin)
    return len(D), weg
def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if len(a) != 1 or not a[0].startswith('https://'): sys.exit(__doc__)
    ziel = a[0].rstrip('/'); key = os.environ.get('CANTORO_SCHLUESSEL') or getpass.getpass('Schlüssel: ')
    try:
        namen, ab = [], None
        while True:
            l = frage(ziel, '/holen/' + ('?ab=' + urllib.parse.quote(ab) if ab else ''), key); namen += [p['name'] for p in l['pakete']]; ab = l.get('weiter')
            if not ab: break
        print(len(namen), 'Pakete')
        pakete = [frage(ziel, '/holen/' + urllib.parse.quote(n, safe=''), key) for n in namen]
    except urllib.error.HTTPError as e: sys.exit('Der Schlüssel stimmt nicht.' if e.code == 401 else f'Cloudflare antwortet mit {e.code}. Später noch einmal versuchen.')
    os.makedirs(ORT, exist_ok=True); wohin = os.path.join(ORT, f'cantoro-paare-cloud-{datetime.datetime.now():%Y-%m-%d-%H%M%S}.zip'); n, weg = packen(pakete, wohin)
    print(n, 'Takte gespeichert' + (f', {weg} unlesbare weggelassen' if weg else '') + (': ' + wohin if n else ''))
    if '--loeschen' in sys.argv and n:
        for p in namen: frage(ziel, '/holen/' + urllib.parse.quote(p, safe=''), key, 'DELETE')
        print('Bei Cloudflare gelöscht.')
if __name__ == '__main__': main()
