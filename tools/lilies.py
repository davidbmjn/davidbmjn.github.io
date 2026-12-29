"""Draws lilies.svg: a row of lilies in two colours, made only from curves. Run from the repo root."""
import math, random
BLUE, PAPER, GOLD = "#1f4287", "#fffdf6", "#c98a1b"
R = random.Random(11)
out = []
def P(pts, close=True):
    return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + ("Z" if close else "")
def smooth(pts, close=False):
    """Catmull-Rom through the points, written as cubic curves."""
    n = len(pts); d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(n - 1):
        p0, p1, p2, p3 = pts[max(i-1, 0)], pts[i], pts[i+1], pts[min(i+2, n-1)]
        c1 = (p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6); c2 = (p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
        d += f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return d + ("Z" if close else "")
def spine(x, y, ang, L, bend, n=9, power=1.6):
    """Points along a curve that starts at angle ang and turns by bend towards its tip."""
    pts = [(x, y, ang)]
    for i in range(1, n + 1):
        a = ang + bend * (i / n) ** power
        x += math.cos(a) * L / n; y += math.sin(a) * L / n; pts.append((x, y, a))
    return pts
def blade(x, y, ang, L, W, bend, fill, stroke, sw=1.5, peak=.5, base=.0, power=1.6, veins=0, vein=None, rib=True):
    s = spine(x, y, ang, L, bend, power=power); n = len(s) - 1; l, r = [], []
    def half(t):
        q = t ** (math.log(.5) / math.log(peak)); return W / 2 * (base * (1 - t) ** 2 + (1 - base * (1 - t) ** 2) * math.sin(math.pi * q) ** .85)
    for i, (a, b, c) in enumerate(s):
        h = half(i / n) if 0 < i < n else (W / 2 * base if i == 0 else 0); nx, ny = -math.sin(c), math.cos(c)
        l.append((a + nx * h, b + ny * h)); r.append((a - nx * h, b - ny * h))
    out.append(f'<path d="{smooth(l + r[::-1], True)}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>')
    v = vein or stroke
    if rib: out.append(f'<path d="{smooth([p[:2] for p in s[1:-1]])}" fill="none" stroke="{v}" stroke-width="{sw*.75:.2f}" stroke-linecap="round"/>')
    for k in range(1, veins + 1):
        for sg in (-1, 1):
            q = []
            for i in range(2, n - 2 - k):
                a, b, c = s[i]; h = half(i / n) * sg * k / (veins + 1); q.append((a - math.sin(c) * h, b + math.cos(c) * h))
            out.append(f'<path d="{smooth(q)}" fill="none" stroke="{v}" stroke-width="{sw*.45:.2f}" stroke-linecap="round" opacity=".6"/>')
    return s
def anther(x, y, a, s):
    out.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{6.2*s:.1f}" ry="{2.5*s:.1f}" fill="{GOLD}" transform="rotate({math.degrees(a):.0f} {x:.1f} {y:.1f})"/>')
def open_flower(x, y, s, rot=0, tilt=.78, look=0):
    """Seen from the front: three narrow petals behind, three wide ones before."""
    def petal(th, L, W, c):
        k = math.hypot(math.cos(th - look), tilt * math.sin(th - look)); a = th
        blade(x + math.cos(a) * 4 * s, y + math.sin(a) * 4 * s, a, L * s * k, W * s * (1.2 - .2 * k), c, PAPER, BLUE, 1.6 * s, peak=.46, base=.3, veins=2, power=2.6)
    for i in range(3): petal(rot + math.pi / 2 + i * 2.0944, 88, 25, (.7, -.6, .55)[i])
    for i in range(3): petal(rot - math.pi / 2 + i * 2.0944, 86, 37, (-.55, .6, -.65)[i])
    out.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{6*s:.1f}" ry="{5*s:.1f}" fill="{BLUE}"/>')
    face = look + .5
    for i in range(6):
        a = face - 1.0 + i * .4; L = (34, 40, 43, 44, 41, 35)[i]; q = spine(x, y, a, L * s, .35 * (1 if i > 2 else -1), n=5)
        out.append(f'<path d="{smooth([p[:2] for p in q])}" fill="none" stroke="{BLUE}" stroke-width="{1.4*s:.1f}"/>'); anther(q[-1][0], q[-1][1], a + 1.45, s * 1.05)
    q = spine(x, y, face + .02, 56 * s, .2, n=5)
    out.append(f'<path d="{smooth([p[:2] for p in q])}" fill="none" stroke="{BLUE}" stroke-width="{2.4*s:.1f}"/><circle cx="{q[-1][0]:.1f}" cy="{q[-1][1]:.1f}" r="{3.8*s:.1f}" fill="{BLUE}"/>')
def trumpet(x, y, s, ang):
    """Seen from the side; x, y is where the flower meets its stalk."""
    for off, b, L, W in ((-.16, -.9, 116, 26), (.16, .9, 116, 26)): blade(x, y, ang + off, L * s, W * s, b, PAPER, BLUE, 1.5 * s, peak=.68, base=.3, power=4, veins=1)
    for b in (-.28, 0, .28):
        q = spine(x, y, ang + b * .4, 124 * s, b, n=8, power=2); out.append(f'<path d="{smooth([p[:2] for p in q[4:]])}" fill="none" stroke="{BLUE}" stroke-width="{1.4*s:.1f}"/>'); anther(q[-1][0], q[-1][1], ang + 1.4, s * 1.05)
    for off, b, L, W in ((-.13, -2.5, 122, 30), (.13, 2.5, 122, 30), (0, .5, 100, 34)): blade(x, y, ang + off, L * s, W * s, b, PAPER, BLUE, 1.6 * s, peak=.6, base=.36, power=4.2, veins=2)
def bud(x, y, s, ang):
    blade(x, y, ang, 88 * s, 21 * s, .12, PAPER, BLUE, 1.6 * s, peak=.6, base=.3, veins=1)
def plant(x, h, lean, heads, s=1.0, nleaf=8):
    a0 = -math.pi / 2 + lean * .3; h *= .56; st = spine(x, 404, a0, h, lean, n=24, power=1.3)
    for i in range(nleaf):                      # leaves first, so that the stem and the flowers lie on top
        t = .06 + .76 * i / nleaf; k = int(t * 24); px, py, pa = st[k]; sd = 1 if i % 2 else -1
        L = (104 - 50 * t) * s * R.uniform(.72, 1.2); blade(px, py, pa + sd * R.uniform(.5, .78), L, R.uniform(15, 19) * s, sd * R.uniform(.55, 1.15), BLUE, PAPER, 1.1, peak=.42, base=.35)
    out.append(f'<path d="{smooth([p[:2] for p in st])}" fill="none" stroke="{PAPER}" stroke-width="{7.2*s:.1f}"/><path d="{smooth([p[:2] for p in st])}" fill="none" stroke="{BLUE}" stroke-width="{4.8*s:.1f}" stroke-linecap="round"/>')
    for kind, back, da, L, sz, *rot in heads:
        px, py, pa = st[-1 - back]; q = spine(px, py, pa + da * .55, L * s, da * .75, n=8)
        out.append(f'<path d="{smooth([p[:2] for p in q])}" fill="none" stroke="{BLUE}" stroke-width="{3.6*s:.1f}" stroke-linecap="round"/>')
        ex, ey, ea = q[-1]
        if kind == "o": open_flower(ex, ey, sz * s, rot[0])
        elif kind == "t": trumpet(ex, ey, sz * s, ea)
        else: bud(ex, ey, sz * s, ea)
O, T, B = "o", "t", "b"
plants = [
 (84, 222, .10, [(T, 0, -.95, 20, .9), (B, 1, .75, 26, .9)], .95), (236, 286, -.05, [(B, 3, -1.0, 32, .9), (T, 1, 1.25, 34, .95), (O, 0, -.2, 16, 1, -.3)], 1),
 (400, 168, .10, [(B, 0, .1, 16, .9), (B, 1, -.85, 24, .8)], .92), (560, 262, -.08, [(T, 0, -1.0, 24, .95), (B, 1, .8, 26, .9)], 1),
 (736, 298, .04, [(B, 3, -.95, 32, .95), (T, 1, 1.25, 36, 1), (O, 0, -.3, 16, 1.06, -.2)], 1.05),
 (906, 172, -.08, [(B, 0, -.15, 16, .9), (B, 1, .85, 24, .85)], .92), (1062, 256, .05, [(T, 0, -1.05, 24, .95), (B, 1, .7, 28, .9)], 1),
 (1226, 290, .03, [(B, 3, -1.0, 30, .9), (T, 1, 1.25, 34, .97), (O, 0, -.2, 14, 1, .15)], 1), (1384, 176, .06, [(B, 0, .15, 16, .95), (B, 1, -.8, 24, .85)], .92)]
for q in sorted(plants, key=lambda q: -q[1]): plant(*q)
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 128 1440 272">{"".join(out)}</svg>'
open("img/lilies.svg", "w").write(svg); print(len(svg))
