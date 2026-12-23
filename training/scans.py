"""Eigene Scans ohne Lösung: Was die App sicher gelesen hat (der Takt geht auf), wird zum Trainingsbeispiel."""
import os
import cv2, numpy as np, torch
from daten import LI, NC, PI
import lernen

def normal(g):
    """örtlicher Papier- und Tintenton wie in js/omrnet.js"""
    h, w = g.shape; St = 160; nx, ny = max(1, -(-w // St)), max(1, -(-h // St)); lo = np.zeros((ny, nx), np.float32); hi = lo.copy()
    for j in range(ny):
        for i in range(nx):
            x0, y0 = max(0, int(min(w - 1, (i + .5) * St)) - 160), max(0, int(min(h - 1, (j + .5) * St)) - 160)
            lo[j, i], hi[j, i] = np.percentile(g[y0:y0 + 320:2, x0:x0 + 320:2], (2, 85)) / 255
    gross = lambda a: cv2.resize(a, (nx * St, ny * St), interpolation=cv2.INTER_LINEAR)[:h, :w]
    a, b = gross(lo), gross(hi); return ((b - g / 255.) / np.maximum(.12, b - a)).clip(-.5, 1.5).astype(np.float32)
@torch.no_grad()
def karten(net, x, dev, T=512, M=48):
    h, w = x.shape; H, W = max(T, -(-h // 32) * 32), max(T, -(-w // 32) * 32); p = np.zeros((H, W), np.float32); p[:h, :w] = x; out = np.zeros((NC, H // 2, W // 2), np.float32)
    achse = lambda n: sorted({min(a, n - T) for a in range(0, max(1, n - 2 * M), T - 2 * M)}); K = [(j, i) for j in achse(H) for i in achse(W)]
    for k in range(0, len(K), 4):
        t = torch.from_numpy(np.stack([p[j:j + T, i:i + T] for j, i in K[k:k + 4]]))[:, None].to(dev)
        with lernen.ac(dev): o = net(t)
        for (j, i), q in zip(K[k:k + 4], torch.sigmoid(o.float()).cpu().numpy()):
            a, b = (0 if j == 0 else M // 2), (0 if i == 0 else M // 2); out[:, j // 2 + a:(j + T) // 2, i // 2 + b:(i + T) // 2] = q[:, a:, b:]
    return out[:, :-(-h // 2), :-(-w // 2)]
def lehren(net, g, S, gut, schlecht, dev, sicher=.55, zweifel=.15):
    """Seite + Takte (x0, x1, oben, unten) -> Trainingsseite"""
    h, w = g.shape; Q = 0; F = (1., .88, 1.12)
    for f in F: # drei Größen mitteln: nur was in allen steht, gilt als sicher
        k = karten(net, normal(g if f == 1 else cv2.resize(g, None, fx=f, fy=f, interpolation=cv2.INTER_AREA if f < 1 else cv2.INTER_LINEAR)), dev); hw = (-(-w // 2), -(-h // 2))
        Q = Q + np.stack([c if c.shape == hw[::-1] else cv2.resize(c, hw, interpolation=cv2.INTER_LINEAR) for c in k]) / len(F)
    H, W = Q.shape[1:]; pts = []; mask = np.zeros((H, W), np.uint8); s = S / 2; weg = np.zeros((H, W), np.uint8)
    # Notenwert und Halsrichtung schließen sich aus: Steht einer sicher da und geht der Takt auf, zählt der schwächere Gegenvorschlag nicht
    klar = {a: cv2.dilate((Q[G].max(0) >= sicher).astype(np.uint8), np.ones((2 * int(s * .5) + 1,) * 2)) > 0 for G in ([0, 1, 2, 3, 4, 5], [8, 9]) for a in G}
    for a in PI:
        q = Q[a]; pk = (q >= cv2.dilate(q, np.ones((5, 5)))) & (q > zweifel)
        for y, x in zip(*np.where(pk)):
            if q[y, x] >= sicher:
                y0, x0 = max(0, y - 1), max(0, x - 1); z = q[y0:y + 2, x0:x + 2]; yy, xx = np.mgrid[y0:y0 + z.shape[0], x0:x0 + z.shape[1]]
                pts.append([a, 2 * (xx * z).sum() / z.sum() + .5, 2 * (yy * z).sum() / z.sum() + .5])
            elif a not in klar or not klar[a][y, x]: cv2.circle(weg, (int(x), int(y)), int(max(2, s * .9)), 1, -1)
    # Rand und Text ohne jede Zeichenspur: dort soll auch künftig nichts gefunden werden
    ruhig = cv2.dilate((Q.max(0) > .1).astype(np.uint8), np.ones((int(6 * s) | 1,) * 2)) == 0; mask[ruhig] = 1
    box = lambda b, r: (slice(max(0, int(b[2] / 2 - r * s)), max(0, int(b[3] / 2 + r * s))), slice(max(0, int(b[0] / 2)), max(0, int(b[1] / 2))))
    for b in gut: mask[box(b, 2.5)] = 1
    for b in schlecht: mask[box(b, 1.5)] = 0
    mask[weg > 0] = 0
    if len(pts) < 20: return None
    P = np.float32(pts); m = mask[P[:, 2].astype(int).clip(0, h - 1) // 2, P[:, 1].astype(int).clip(0, w - 1) // 2] > 0
    if m.sum() < 20: return None
    # gezielt wird nur auf sichere Zeichen; die übrigen liegen unter der Maske und zählen nicht
    return dict(img=g, pts=P[m], lines=np.zeros((0, 5), np.float32), s=np.float32(S), maske=mask * 255, karten=(Q[LI] * 255).astype(np.uint8))
