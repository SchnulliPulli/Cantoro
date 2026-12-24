"""Das zweite, kleine Netz (vendor/omr/nach.bin): liest einzelne Noten und Pausen aus zweifelhaften Takten noch einmal.
Es sieht je Zeichen einen Ausschnitt in höherer Auflösung (14 statt 10,5 Pixel je Linienabstand), das Zeichen in der Mitte.
Aufruf:  python nachlesen.py seiten 1600   |   python nachlesen.py lernen 1.0 (Stunden)   |   python nachlesen.py export ordner"""
import glob, json, math, os, random, sys, time
import cv2, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from torch.utils.data import DataLoader, IterableDataset, get_worker_info
from netz import CB, Res
HIER = os.path.dirname(os.path.abspath(__file__))
W, H, PX = 160, 192, 14.0           # Ausschnitt in Pixeln, Pixel je Linienabstand
WERT = ['w', 'h', 'q', 'e', 's', 't', 'grace', 'Rw', 'Rh', 'Rq', 'Re', 'Rs', 'Rt', 'nix']; ART = ['dot', 'up', 'down', 'trip']
NW, NA = len(WERT), len(ART)
# Nummern der Zeichen in den Seiten (siehe seiten.py)
C_KOPF, C_PAUSE, C_ART = range(0, 7), range(22, 28), {7: 0, 8: 1, 9: 2, 10: 3}

def ziele(pts):
    """-> [x, y, Klasse, Punkt, auf, ab, Triole], dazu die Lage aller übrigen Zeichen (dort steht keine Note)"""
    a = {}; o = {}
    for c, x, y in pts:
        c = int(c); k = (round(float(x), 2), round(float(y), 2))
        if c in C_KOPF: a[k] = [k[0], k[1], c, 0, 0, 0, 0]
        elif c in C_PAUSE: a[k] = [k[0], k[1], c - 22 + 7, 0, 0, 0, 0]
        elif c not in C_ART and c != 11: o[k] = k
    for c, x, y in pts:
        c = int(c); k = (round(float(x), 2), round(float(y), 2))
        if c in C_ART and k in a: a[k][3 + C_ART[c]] = 1
    return np.float32(list(a.values())).reshape(-1, 7), np.float32(list(o.values())).reshape(-1, 2)

def ausschnitt(img, S, x, y, R, nr, streng=1.0):
    leicht = R.random() < .3; lv = 0 if leicht else streng
    k = PX / S * R.uniform(.9, 1.1); an = R.uniform(.93, 1.07); rot = math.radians(R.gauss(0, 1.3)); sh = R.gauss(0, .015) * lv
    x += R.gauss(0, .13) * S; y += R.gauss(0, .11) * S
    A = np.array([[math.cos(rot) / k, -math.sin(rot) / k * an], [math.sin(rot) / k, math.cos(rot) / k * an]]) @ np.array([[1, sh], [0, 1]])
    r = int(max(W, H) / k * .85) + 8; xi, yi = int(x), int(y); x0, y0 = max(0, xi - r), max(0, yi - r); f = img[y0:yi + r, x0:xi + r].astype(np.float32) / 255
    if min(f.shape) < 20: return None
    if R.random() < .4: # fetter oder dünner Druck
        q = R.uniform(.3, 1); n = R.choice([2, 2, 3]); m = cv2.erode(f, np.ones((n, n))) if R.random() < .6 else cv2.dilate(f, np.ones((2, 2))); f = f * (1 - q) + m * q
    if not leicht and R.random() < .75: # die Vorlage war gröber aufgelöst: Fotos und Scans haben 7 bis 20 Pixel je Linienabstand
        z = R.uniform(7.5, 20) / S
        if z < .95: g = cv2.resize(f, None, fx=z, fy=z, interpolation=cv2.INTER_AREA); g = cv2.GaussianBlur(g, (0, 0), R.uniform(.2, .8)) if R.random() < .5 else g; f = cv2.resize(g, (f.shape[1], f.shape[0]), interpolation=cv2.INTER_LINEAR)
    if k < 1: f = cv2.GaussianBlur(f, (0, 0), max(.01, .42 * (1 / k - .8)))
    M = np.array([[A[0, 0], A[0, 1], x - x0 - A[0, 0] * W / 2 - A[0, 1] * H / 2], [A[1, 0], A[1, 1], y - y0 - A[1, 0] * W / 2 - A[1, 1] * H / 2]])
    f = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderValue=1.)
    if not leicht:
        f = cv2.GaussianBlur(f, (0, 0), R.uniform(.15, 1.5))
        if R.random() < .15: n = R.choice([3, 5]); K = np.zeros((n, n), np.float32); K[(n // 2, slice(None)) if R.random() < .5 else (slice(None), n // 2)] = 1 / n; f = cv2.filter2D(f, -1, K)
        ink = R.uniform(0, .45); pap = R.uniform(max(.55, ink + .22), 1); f = ink + (pap - ink) * f
        a = R.uniform(0, 6.3); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); f = f * (1 - R.uniform(0, .35) * np.clip(((xx - W / 2) * math.cos(a) + (yy - H / 2) * math.sin(a)) / W + .5, 0, 1))
        if R.random() < .15: j = f[:, ::-1]; f = f - (j.max() - j) * R.uniform(.03, .15)
        f = f + nr.normal(0, R.uniform(0, .055), f.shape).astype(np.float32)
        if R.random() < .12: f = np.where(f < f.min() + (f.max() - f.min()) * R.uniform(.35, .65), 0., 1.).astype(np.float32)
        elif R.random() < .5: f = cv2.imdecode(cv2.imencode('.jpg', (np.clip(f, 0, 1) * 255).astype(np.uint8), [1, R.randint(25, 90)])[1], 0).astype(np.float32) / 255
        for _ in range(R.randint(1, 4) if R.random() < .15 else 0): cv2.circle(f, (R.randint(0, W), R.randint(0, H)), R.randint(1, 2), float(ink), -1, cv2.LINE_AA)
        if R.random() < .08: cv2.line(f, (R.randint(0, W), R.randint(0, H)), (R.randint(0, W), R.randint(0, H)), float(R.uniform(0, 1)), R.randint(1, 2), cv2.LINE_AA)
    return norm(np.clip(f, 0, 1))
def norm(f):
    """genauso in js/omrnach.js: Papier 0, Tinte 1, nach dem Histogramm in 256 Stufen"""
    lo, hi = np.percentile(f, 2), np.percentile(f, 85); return ((hi - f) / max(.12, hi - lo)).clip(-.5, 1.5).astype(np.float32)

GEW = np.array([1.6, 1, .8, .9, 1.3, 1.6, 1.2, 1.4, 1.6, 1.1, 1.3, 1.6, 1.8])
class DS(IterableDataset):
    def __init__(s, ordner, seed=0): s.fs = [f for f in sorted(glob.glob(os.path.join(ordner, '*.npz'))) if '.tmp' not in f]; s.seed = seed
    def __iter__(s):
        cv2.setNumThreads(1); wi = get_worker_info(); q = (wi.id if wi else 0) + s.seed * 101; R = random.Random(q); nr = np.random.RandomState(q); da = []
        while True:
            if len(da) < 24 or R.random() < .02:
                try: d = dict(np.load(R.choice(s.fs)))
                except Exception: continue
                Z, O = ziele(d['pts'])
                if len(Z) < 8: continue
                n = np.bincount(Z[:, 2].astype(int), minlength=13); p = (GEW / np.sqrt(np.maximum(n, 1)))[Z[:, 2].astype(int)]; da.append((d['img'], float(d['s']), Z, O, np.cumsum(p / p.sum())))
                if len(da) > 24: da.pop(R.randrange(24))
                if len(da) < 4: continue
            img, S, Z, O, P = R.choice(da)
            if R.random() < .8: z = Z[min(len(Z) - 1, int(np.searchsorted(P, R.random())))]; x, y, t = z[0], z[1], z[2:]
            else: # Stellen, an denen nichts steht: neben Noten, auf anderen Zeichen, irgendwo
                u = R.random()
                if u < .45: z = Z[R.randrange(len(Z))]; x, y = z[0] + R.choice([0, 0, -1, 1]) * R.uniform(.9, 2.2) * S, z[1] + R.choice([-1, 1]) * R.uniform(.75, 3.2) * S
                elif u < .8 and len(O): x, y = O[R.randrange(len(O))]
                else: z = Z[R.randrange(len(Z))]; x, y = z[0] + R.uniform(-6, 6) * S, z[1] + R.uniform(-5, 5) * S
                if (np.hypot((Z[:, 0] - x) / 1.25, Z[:, 1] - y) < .66 * S).any(): continue
                t = np.float32([13, 0, 0, 0, 0])
            f = ausschnitt(img, S, float(x), float(y), R, nr)
            if f is not None: yield f[None], np.float32(t)

class Nach(nn.Module):
    def __init__(s, w=(16, 32, 48, 64, 96), d=(2, 2, 3)):
        super().__init__(); s.net = nn.ModuleList([CB(1, w[0], 3, 2), CB(w[0], w[1], 3, 2), Res(w[1])])
        for i, n in enumerate(d): s.net.append(CB(w[i + 1], w[i + 2], 3, 2)); s.net.extend(Res(w[i + 2]) for _ in range(n if i < 2 else 1))
        s.eng = CB(w[4], 32, 1); s.flach = nn.Sequential(nn.Conv2d(32, 128, (H // 32, W // 32), bias=False), nn.BatchNorm2d(128), nn.ReLU()); s.aus = nn.Conv2d(128, NW + NA, 1)
    def forward(s, x):
        for m in s.net: x = m(x)
        return s.aus(F.dropout(s.flach(s.eng(x)), .2, s.training))[:, :, 0, 0]
def kosten(o, t):
    k = t[:, 0].long(); a = F.cross_entropy(o[:, :NW], k, label_smoothing=.02)
    m = torch.stack([k < 13, k < 7, k < 7, k < 6], 1).float(); m[:, 1:3] *= (k != 0)[:, None].float()
    return a + (F.binary_cross_entropy_with_logits(o[:, NW:], t[:, 1:], reduction='none') * m).sum() / m.sum().clamp(min=1) * 2
def pruefen(net, satz):
    net.eval(); r = n = d = e = 0; V = np.zeros((NW, NW), int)
    with torch.no_grad():
        for x, t in satz:
            o = net(x); k = t[:, 0].long(); p = o[:, :NW].argmax(1); r += (p == k).sum().item(); n += len(k); q = k < 13; d += ((o[:, NW] > 0) == (t[:, 1] > .5))[q].sum().item(); e += q.sum().item(); np.add.at(V, (k.numpy(), p.numpy()), 1)
    net.train(); return r / n, d / e, V
def lernen(ordner, pruef, ziel, stunden, B=64, lr0=2e-3, helfer=2, dev='cpu'):
    if dev == 'cpu': torch.set_num_threads(max(1, (os.cpu_count() or 4) - 1))
    net = Nach().to(dev); ema = {k: v.clone() for k, v in net.state_dict().items()}; opt = torch.optim.AdamW(net.parameters(), 1e-3, weight_decay=2e-4); i = 0; alt = 0.
    if os.path.exists(ziel + '.stand'): z = torch.load(ziel + '.stand', map_location=dev); net.load_state_dict(z['net']); ema = z['ema']; opt.load_state_dict(z['opt']); i = z['i']; alt = z['t']
    print('Gewichte:', sum(p.numel() for p in net.parameters()), flush=True)
    it = iter(DataLoader(DS(pruef, 9), 64)); satz = [next(it) for _ in range(24)]; mess = Nach(); t0 = lm = lp = time.time(); dl = iter(DataLoader(DS(ordner, int(t0) % 99991), B, num_workers=helfer, prefetch_factor=4 if helfer else None, pin_memory=dev == 'cuda')); av = None
    zeit = lambda: alt + time.time() - t0
    def sichern(): torch.save(dict(net=net.state_dict(), ema=ema, opt=opt.state_dict(), i=i, t=zeit()), ziel + '.stand'); torch.save(dict(net=ema), ziel)
    while zeit() < stunden * 3600:
        x, t = next(dl); x, t = x.to(dev), t.to(dev); fr = zeit() / (stunden * 3600); lr = lr0 * min(1, (i + 1) / 200) * (.5 + .5 * math.cos(math.pi * min(1, fr))) + 1e-5
        for g in opt.param_groups: g['lr'] = lr
        with torch.autocast(dev, torch.bfloat16): o = net(x)
        l = kosten(o.float(), t); opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(net.parameters(), 5.); opt.step(); i += 1; av = l.item() if av is None else .98 * av + .02 * l.item(); d = min(.998, (i + 1) / (i + 20))
        with torch.no_grad():
            for k, w in net.state_dict().items(): ema[k].lerp_(w, 1 - d) if w.is_floating_point() else ema[k].copy_(w)
        if time.time() - lp > 30: lp = time.time(); print(f'  {zeit() / 60:5.1f} min · Schritt {i} · Fehler {av:.3f}', flush=True)
        if time.time() - lm > 300: lm = time.time(); sichern(); mess.load_state_dict({k: v.cpu() for k, v in ema.items()}); a, b, _ = pruefen(mess, satz); print(f'  Prüfung: Zeichen {a * 100:.2f} %, Punkt {b * 100:.2f} %', flush=True)
    sichern(); mess.load_state_dict({k: v.cpu() for k, v in ema.items()}); a, b, V = pruefen(mess, satz); print(f'Fertig: Zeichen {a * 100:.2f} %, Punkt {b * 100:.2f} %'); print(WERT); print(V)
def export(quelle, ordner):
    """BatchNorm einrechnen, 8 Bit je Ausgangskanal: nach.bin, nach.json"""
    n = Nach(); n.load_state_dict(torch.load(quelle, map_location='cpu')['net']); n.eval(); L = []; bau = []
    def cb(m): c, b = m[0], m[1]; g = b.weight / torch.sqrt(b.running_var + b.eps); L.append((c.weight * g[:, None, None, None], b.bias - b.running_mean * g))
    for m in n.net:
        if isinstance(m, Res): cb(m.a); cb(m.b); bau.append('r')
        else: cb(m); bau.append('d')
    cb(n.eng); cb(n.flach); L.append((n.aus.weight, n.aus.bias)); out = []; meta = []
    for w, b in L:
        w = w.detach().numpy(); s = np.abs(w).reshape(w.shape[0], -1).max(1) / 127 + 1e-12; q = np.round(w / s[:, None, None, None]).astype(np.int8).transpose(2, 3, 1, 0); raw = q.tobytes()
        out += [raw, b'\0' * ((-len(raw)) % 4), s.astype(np.float32).tobytes(), b.detach().numpy().astype(np.float32).tobytes()]; meta.append(list(q.shape))
    os.makedirs(ordner, exist_ok=True); open(os.path.join(ordner, 'nach.bin'), 'wb').write(b''.join(out)); json.dump(dict(layers=meta, bau=''.join(bau), w=W, h=H, px=PX), open(os.path.join(ordner, 'nach.json'), 'w'))
if __name__ == '__main__':
    A = sys.argv[1:] or ['hilfe']; arb = os.environ.get('CANTORO_ARBEIT', os.path.join(HIER, 'arbeit')); sd, pd, z = (os.path.join(arb, q) for q in ('seiten2', 'pruef2', 'nach.pt'))
    if A[0] == 'seiten':
        import seiten; p = max(1, (os.cpu_count() or 4) - 1); seiten.erzeugen(pd, 50, p, seed=990000, gross=True); seiten.erzeugen(sd, int(A[1]) if len(A) > 1 else 1600, p, gross=True)
    elif A[0] == 'lernen': lernen(sd, pd, z, float(A[1]) if len(A) > 1 else 1., dev='cuda' if torch.cuda.is_available() else 'cpu')
    elif A[0] == 'export': export(z, A[1] if len(A) > 1 else os.path.join(HIER, 'ergebnis'))
    else: print(__doc__)
