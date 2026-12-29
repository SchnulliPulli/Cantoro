"""Training auf der Grafikkarte, Prüfung auf festen Ausschnitten und Export für die App."""
import json, math, os, random, time
import numpy as np, torch
from torch.utils.data import DataLoader
import daten
from daten import DS, LI, NC, PI
from netz import CB, Net, Res

def still(_):
    """Strg+C beendet nur den Hauptprozess, nicht mit Fehlermeldungen jeden Helfer"""
    import signal; signal.signal(signal.SIGINT, signal.SIG_IGN)
def geraet(zwang=None):
    if zwang: return zwang
    return 'cuda' if torch.cuda.is_available() else 'cpu'
def stapel():
    g = torch.cuda.get_device_properties(0).total_memory / 2**30 if torch.cuda.is_available() else 0
    return 48 if g > 11 else 32 if g > 7 else 24 if g > 5 else 12 if g > 3 else 8 # 32 brauchen knapp 5 GB, 48 gut 7
def laden(f, dev='cpu'):
    n = Net(NC); n.load_state_dict({k: v.float() if v.is_floating_point() else v for k, v in torch.load(f, map_location='cpu', weights_only=True)['net'].items()})
    return n.to(dev)
def kosten(o, y, v):
    """v = 0: Stelle zählt nicht (unsichere Bereiche gelesener Scans)"""
    p, t = o[:, PI], y[:, PI]; q = torch.sigmoid(p); pos = (t > .93).float() * v
    lp, ln = torch.nn.functional.logsigmoid(p), torch.nn.functional.logsigmoid(-p)
    l1 = -(pos * (1 - q)**2 * lp + (v - pos) * (1 - t)**4 * q**2 * ln).sum() / pos.sum().clamp(min=1)
    l2 = torch.nn.functional.binary_cross_entropy_with_logits(o[:, LI], y[:, LI], pos_weight=torch.tensor(3., device=o.device), reduction='none')
    return l1, (l2 * v).sum() / (v.sum() * len(LI)).clamp(min=1)
def ac(dev):
    if dev != 'cuda': return torch.autocast('cpu', enabled=False)
    return torch.autocast('cuda', torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16)

def pruefsatz(ordner, n=160):
    """ordner: einer oder mehrere, aus denen dann reihum gleich viele Ausschnitte kommen"""
    R = random.Random(77); nr = np.random.RandomState(77); D = [ordner] if isinstance(ordner, str) else ordner; F = [sorted(os.path.join(d, f) for f in os.listdir(d) if f.endswith('.npz') and '.tmp' not in f) for d in D]; o = []
    while len(o) < n:
        r = daten.crop(dict(np.load(R.choice(F[len(o) % len(F)]))), R, nr)
        if r is not None: o.append(r)
    return [tuple(torch.from_numpy(np.stack([q[i] for q in o[k:k + 8]])) for i in range(3)) for k in range(0, n, 8)]
@torch.no_grad()
def pruefen(net, satz, dev):
    """Fehlerwert und Trefferquote (F) der Zeichen auf Ausschnitten, die nie im Training sind"""
    war = net.training; net.eval(); s = 0; tp = fp = fn = 0
    for x, y, v in satz:
        with ac(dev): o = net(x.to(dev))
        o = o.float(); y = y.to(dev); a, b = kosten(o, y, v.to(dev)); s += (a + 4 * b).item()
        q = torch.sigmoid(o[:, PI]); t = y[:, PI]; mp = lambda z, k: torch.nn.functional.max_pool2d(z, k, 1, k // 2)
        pk = (q > .4) & (q == mp(q, 5)); gt = (t > .93) & (t == mp(t, 3))
        g2, p2 = mp(gt.float(), 5) > 0, mp(pk.float(), 5) > 0
        tp += (gt & p2).sum().item(); fn += (gt & ~p2).sum().item(); fp += (pk & ~g2).sum().item()
    net.train(war); return s / len(satz), 2 * tp / max(1, 2 * tp + fp + fn)

def training(start, ziel, ordner, stunden, lr0, prozesse, pruef, dev=None, B=None):
    """Zeitgesteuert; unterbrechbar mit Strg+C, macht beim nächsten Aufruf an derselben Stelle weiter."""
    dev = geraet(dev); B = B or stapel(); torch.backends.cudnn.benchmark = True
    if dev == 'cpu': torch.set_num_threads(max(1, (os.cpu_count() or 2) - prozesse)); print('ACHTUNG: keine NVIDIA-Karte gefunden, das Training läuft sehr langsam auf dem Prozessor.')
    else: print('Grafikkarte:', torch.cuda.get_device_name(0), f'· Stapel {B}')
    # Windows lagert sonst unbemerkt in den Arbeitsspeicher aus und wird viel langsamer; so greift die Verkleinerung des Stapels
    if dev == 'cuda' and os.name == 'nt': torch.cuda.set_per_process_memory_fraction(.92)
    stand = ziel + '.stand'; net = laden(start, dev).to(memory_format=torch.channels_last); net.train()
    ema = {k: v.clone() for k, v in net.state_dict().items()}; opt = torch.optim.AdamW(net.parameters(), lr0, weight_decay=1e-2); vorher = 0.; i = 0
    if os.path.exists(stand):
        s = torch.load(stand, map_location=dev, weights_only=True); net.load_state_dict(s['net']); ema = s['ema']; opt.load_state_dict(s['opt']); vorher = s['zeit']; i = s['i']; print(f'Weiter nach {vorher / 3600:.1f} h')
    # nur für float16 ohne bfloat16 nötig
    sk = torch.amp.GradScaler('cuda', enabled=dev == 'cuda' and not torch.cuda.is_bf16_supported())
    satz = pruefsatz(pruef); gesamt = stunden * 3600; av = None; mess = Net(NC).to(dev)
    def sichern(fertig=False):
        torch.save(dict(net=net.state_dict(), ema=ema, opt=opt.state_dict(), zeit=zeit(), i=i), stand + '.tmp'); os.replace(stand + '.tmp', stand)
        torch.save(dict(net=ema), ziel + '.tmp'); os.replace(ziel + '.tmp', ziel)
        if fertig: os.remove(stand)
    def messen():
        mess.load_state_dict(ema); return pruefen(mess, satz, dev)
    if not i: a, f = messen(); print(f'Ausgangswert: Fehler {a:.3f}, Zeichen richtig {f * 100:.2f} %', flush=True)
    t0 = time.time(); zeit = lambda: vorher + time.time() - t0; ls = lm = lp = time.time(); n0 = i
    mk = lambda: iter(DataLoader(DS(ordner, int(time.time()) % 100000), B, num_workers=prozesse, pin_memory=dev == 'cuda', worker_init_fn=still, prefetch_factor=2 if prozesse else None))
    dl = mk()
    try:
        while zeit() < gesamt:
            x, y, v = (z.to(dev, non_blocking=True) for z in next(dl)); y = y.float() / 255; v = v.float(); fr = min(1, zeit() / gesamt)
            for g in opt.param_groups: g['lr'] = lr0 * min(1, (i - n0 + 1) / 200) * (.5 + .5 * math.cos(math.pi * fr)) + lr0 * .01
            try:
                with ac(dev): o = net(x.to(memory_format=torch.channels_last))
                a, b = kosten(o.float(), y, v); l = a + 4 * b
                if not torch.isfinite(l): opt.zero_grad(); continue
                opt.zero_grad(); sk.scale(l).backward(); sk.unscale_(opt); torch.nn.utils.clip_grad_norm_(net.parameters(), 5.); sk.step(opt); sk.update()
            except torch.cuda.OutOfMemoryError:
                if B <= 4: raise
                o = l = a = b = None; opt.zero_grad(); torch.cuda.empty_cache(); B = B * 3 // 4; print(f'Speicher der Karte zu knapp, Stapel jetzt {B}'); dl = mk(); continue
            i += 1; d = min(.9995, (i + 1) / (i + 20))
            with torch.no_grad():
                for k, w in net.state_dict().items():
                    if w.is_floating_point(): ema[k].lerp_(w, 1 - d)
                    else: ema[k].copy_(w)
            if i % 10 == 0: q = l.item(); av = q if av is None else .95 * av + .05 * q
            jetzt = time.time()
            if jetzt - lp > 30 and av is not None: print(f'  {zeit() / 3600:5.2f} von {stunden} h · Schritt {i} · {(i - n0) * B / (jetzt - t0):.0f} Ausschnitte/s · Fehler {av:.3f}', flush=True); lp = jetzt
            if jetzt - ls > 300: sichern(); ls = time.time()
            if jetzt - lm > 1200: a, f = messen(); print(f'  Prüfung: Fehler {a:.3f}, Zeichen richtig {f * 100:.2f} %', flush=True); lm = time.time()
    except KeyboardInterrupt:
        sichern(); print('\nUnterbrochen und gesichert. Beim nächsten Start geht es hier weiter.'); raise
    sichern(True); a, f = messen(); print(f'Fertig: Fehler {a:.3f}, Zeichen richtig {f * 100:.2f} %', flush=True)
    return a, f

def export(quelle, ziel):
    """BatchNorm einrechnen, auf 8 Bit je Ausgangskanal runden: model.bin und model.json für die App"""
    n = laden(quelle); n.eval(); L = []
    def cb(m):
        c, b = m[0], m[1]; g = b.weight / torch.sqrt(b.running_var + b.eps); L.append((c.weight * g[:, None, None, None], b.bias - b.running_mean * g))
    for m in n.stem: cb(m)
    for d in n.down:
        for m in d:
            if isinstance(m, Res): cb(m.a); cb(m.b)
            else: cb(m)
    for k in range(4): cb(n.lat[k]); cb(n.up[k])
    cb(n.fin); L.append((n.out.weight, n.out.bias)); out = []; meta = []
    for w, b in L:
        w = w.detach().numpy(); s = np.abs(w).reshape(w.shape[0], -1).max(1) / 127 + 1e-12; q = np.round(w / s[:, None, None, None]).astype(np.int8).transpose(2, 3, 1, 0); raw = q.tobytes()
        out += [raw, b'\0' * ((-len(raw)) % 4), s.astype(np.float32).tobytes(), b.detach().numpy().astype(np.float32).tobytes()]; meta.append(list(q.shape))
    os.makedirs(ziel, exist_ok=True)
    with open(os.path.join(ziel, 'model.bin'), 'wb') as f: f.write(b''.join(out))
    with open(os.path.join(ziel, 'model.json'), 'w') as f: json.dump(dict(layers=meta, widths=[24, 48, 80, 128, 160], depth=[2, 2, 3, 2]), f)
