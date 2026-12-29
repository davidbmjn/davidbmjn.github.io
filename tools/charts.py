"""Draws the three charts in fed-challenge.html. Run from the repo root."""
import math, re
BLUE, RED, INK, SOFT, LINE = "#1f4287", "#9b2f46", "#1f2a2c", "#5d6462", "#dcd6c7"
# FRED, downloaded 2026-12-29. Price indices, January 2018 to August 2026.
PCEPI = [float(x) for x in """101.199 101.416 101.524 101.766 101.941 102.029 102.137 102.208 102.418 102.595 102.630 102.701
102.648 102.836 103.069 103.360 103.435 103.484 103.622 103.670 103.733 103.917 104.024 104.307
104.490 104.573 104.271 103.838 103.942 104.270 104.578 104.870 105.057 105.151 105.258 105.699
106.065 106.441 107.019 107.553 108.069 108.668 109.162 109.599 109.948 110.700 111.435 112.088
112.678 113.370 114.425 114.688 115.401 116.512 116.650 116.924 117.307 117.902 118.221 118.372
118.938 119.265 119.564 119.886 120.129 120.410 120.571 120.944 121.403 121.557 121.636 121.760
122.206 122.613 123.093 123.289 123.369 123.504 123.701 123.891 124.146 124.482 124.666 124.984
125.423 125.770 125.869 126.163 126.408 126.730 126.906 127.229 127.601 127.790 128.045 128.455
128.845 129.293 130.105 130.672 131.241 131.106 131.191 131.635""".split()]
CORE = [float(x) for x in """101.007 101.198 101.419 101.602 101.780 101.872 102.006 102.016 102.205 102.366 102.556 102.735
102.870 102.963 103.058 103.265 103.371 103.560 103.678 103.797 103.873 104.028 104.092 104.322
104.507 104.711 104.632 104.293 104.402 104.565 104.937 105.243 105.410 105.507 105.605 105.896
106.168 106.435 106.865 107.493 107.989 108.522 108.971 109.340 109.548 110.119 110.671 111.280
111.822 112.362 112.807 113.178 113.571 114.273 114.658 115.248 115.727 116.186 116.520 116.923
117.415 117.825 118.295 118.671 119.061 119.350 119.515 119.662 120.053 120.321 120.525 120.694
121.201 121.570 122.016 122.252 122.406 122.667 122.872 123.135 123.462 123.816 123.989 124.198
124.609 125.002 125.144 125.524 125.818 126.133 126.363 126.646 126.940 127.165 127.363 127.765
128.270 128.701 129.030 129.395 129.796 129.969 130.153 130.516""".split()]
yoy = lambda s: [100 * (s[i] / s[i-12] - 1) for i in range(12, len(s))]
HEAD, COREY = yoy(PCEPI), yoy(CORE)                       # January 2019 to August 2026
UNEMP = {"Aug 2025": 4.3, "Aug 2026": 4.1}; LONGRUN = 4.15   # UNRATE, UNRATECTMLR
# Slide 28 (Atlanta Fed): height of each corner point in the slide image, third quarter 2021 to third quarter 2026.
px = lambda ys: [(1429 - y) / 157.25 for y in ys]
T93 = px([750,410,221,241,158,184,268,316,514,665,716,783,793,758,790,787,788,823,737,704,688])
T99 = px([910,434,216,207,87,108,187,234,449,625,682,765,803,763,795,798,817,870,766,722,686])
FFR = px([1415,1416,1410,1308,1086,855,718,644,601,591,591,591,601,698,748,748,754,815,856,857,852])
MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()

class Chart:
    def __init__(s, W, H, L, R, T, B, x, y, fs): s.W, s.H, s.L, s.R, s.T, s.B, s.xr, s.yr, s.fs, s.o = W, H, L, R, T, B, x, y, fs, []
    def X(s, v): return s.L + (v - s.xr[0]) / (s.xr[1] - s.xr[0]) * (s.W - s.L - s.R)
    def Y(s, v): return s.H - s.B - (v - s.yr[0]) / (s.yr[1] - s.yr[0]) * (s.H - s.T - s.B)
    def text(s, x, y, t, a="start", c=INK, w=400): s.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{a}" fill="{c}" font-size="{s.fs}" font-weight="{w}">{t}</text>')
    def line(s, x1, y1, x2, y2, c=LINE, w=1, d=""): s.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{c}" stroke-width="{w}"{f" stroke-dasharray=\"{d}\"" if d else ""}/>')
    def path(s, xs, ys, c, w=2.4, d=""): s.o.append(f'<path d="M{"L".join(f"{s.X(a):.1f} {s.Y(b):.1f}" for a, b in zip(xs, ys))}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round"{f" stroke-dasharray=\"{d}\"" if d else ""}/>')
    def dot(s, x, y, c, r=5, tip="", hollow=False): s.o.append(f'<circle cx="{s.X(x):.1f}" cy="{s.Y(y):.1f}" r="{r}" fill="{"#fbf8f0" if hollow else c}" stroke="{c if hollow else "#fbf8f0"}" stroke-width="2"/>' + (f'<circle cx="{s.X(x):.1f}" cy="{s.Y(y):.1f}" r="13" fill="transparent"><title>{tip}</title></circle>' if tip else ""))
    def grid(s, vals, unit="%"):
        for v in vals: s.line(s.L, s.Y(v), s.W - s.R, s.Y(v)); s.text(s.L - 8, s.Y(v) + s.fs * .35, f"{v}{unit}", "end", SOFT)
    def hover(s, xs, series, label):
        """Invisible columns with a tooltip for each date."""
        st = s.X(xs[1]) - s.X(xs[0])
        for i, x in enumerate(xs): s.o.append(f'<rect x="{s.X(x)-st/2:.1f}" y="{s.T}" width="{st:.1f}" height="{s.H-s.T-s.B}" fill="transparent"><title>{label(i)}: ' + ", ".join(f"{n} {v[i]:.1f}%" for n, v in series) + "</title></rect>")
    def svg(s, cls, title): return f'<svg class="{cls}" viewBox="0 0 {s.W} {s.H}" role="img" aria-label="{title}">{"".join(s.o)}</svg>'

def both(draw, title): return "\n" + draw(False).svg("wide", title) + "\n" + draw(True).svg("small", title) + "\n"
def size(small, H=360): return dict(W=360, H=320, fs=14) if small else dict(W=760, H=H, fs=15)

def bullseye(sm):
    z = size(sm); c = Chart(z["W"], z["H"], 44, 12, 30, 50, (3, 6), (0, 5), z["fs"])
    for v in range(6): c.text(c.L - 8, c.Y(v) + 5, f"{v}%", "end", SOFT)
    for v in (3, 4, 5, 6): c.text(c.X(v), c.H - c.B + 21, f"{v}%", {3: "start", 6: "end"}.get(v, "middle"), SOFT)
    c.text(0, 14, "Inflation"); c.text(c.W - c.R, c.H - 6, "Unemployment rate", "end")
    c.line(c.L, c.Y(0), c.W - c.R, c.Y(0)); c.line(c.L, c.Y(2), c.W - c.R, c.Y(2), SOFT, 1.5); c.line(c.X(LONGRUN), c.T, c.X(LONGRUN), c.Y(0), SOFT, 1.5)
    c.text(c.W - c.R, c.Y(2) + 19, "Goal: 2% inflation", "end", SOFT); c.text(c.X(LONGRUN) + 8, c.Y(0) - 9, "Long-run level: 4.15%", "start", SOFT)
    a, b = (UNEMP["Aug 2025"], HEAD[79]), (UNEMP["Aug 2026"], HEAD[91])
    c.line(c.X(a[0]), c.Y(a[1]), c.X(b[0]), c.Y(b[1]), BLUE, 1.5, "4 4")
    c.dot(*a, BLUE, 7, f"August 2025: unemployment {a[0]}%, inflation {a[1]:.1f}%", True); c.dot(*b, BLUE, 8, f"August 2026: unemployment {b[0]}%, inflation {b[1]:.1f}%")
    c.text(c.X(a[0]) + 14, c.Y(a[1]) + 5, f"August 2025: {a[1]:.1f}%"); c.text(c.X(b[0]) + 20, c.Y(b[1]) - 4, f"August 2026: {b[1]:.1f}%", w=600)
    return c
def inflation(sm):
    z = size(sm); c = Chart(z["W"], z["H"], 40, 76 if sm else 128, 14, 30, (2019, 2026.67), (0, 8), z["fs"]); xs = [2019 + (i + .5) / 12 for i in range(92)]
    c.grid((0, 2, 4, 6, 8))
    for y in ((2019, 2022, 2025) if sm else range(2019, 2027)): c.text(c.X(y + (.33 if y == 2026 else .5)), c.H - 8, str(y), "middle", SOFT)
    c.line(c.L, c.Y(2), c.W - c.R, c.Y(2), INK, 1.5, "6 4"); c.text(c.W - c.R + 8, c.Y(2) + 5, "Goal 2%", c=SOFT)
    c.path(xs, COREY, RED); c.path(xs, HEAD, BLUE); c.dot(xs[-1], HEAD[-1], BLUE); c.dot(xs[-1], COREY[-1], RED)
    e = c.W - c.R + 10
    c.text(e, c.Y(HEAD[-1]) - (3 if not sm else 5), f"{'All ' if sm else 'All prices '}{HEAD[-1]:.1f}%", c=BLUE, w=600); c.text(e, c.Y(COREY[-1]) + (13 if not sm else 11), f"{'Core ' if sm else 'Core '}{COREY[-1]:.1f}%", c=RED, w=600)
    c.hover(xs, (("all prices", HEAD), ("core", COREY)), lambda i: f"{MON[i % 12]} {2019 + i // 12}"); return c
def taylor(sm):
    z = size(sm); c = Chart(z["W"], z["H"], 40, 76 if sm else 128, 14, 30, (2021.5, 2026.75), (0, 9), z["fs"]); xs = [2021.625 + i / 4 for i in range(21)]
    c.grid((0, 2, 4, 6, 8))
    for y in ((2022, 2024, 2026) if sm else range(2022, 2027)): c.text(c.X(y + (.37 if y == 2026 else .5)), c.H - 8, str(y), "middle", SOFT)
    c.path(xs, T99, RED, 2.2, "6 4"); c.path(xs, T93, RED); c.path(xs, FFR, BLUE, 3); c.dot(xs[-1], T93[-1], RED); c.dot(xs[-1], FFR[-1], BLUE)
    e = c.W - c.R + 10
    if sm: c.text(e, c.Y(T93[-1]) - 6, "Rules", c=RED, w=600); c.text(e, c.Y(T93[-1]) + 10, f"{T93[-1]:.1f}%", c=RED, w=600); c.text(e, c.Y(FFR[-1]) + 10, "Actual", c=BLUE, w=600); c.text(e, c.Y(FFR[-1]) + 26, f"{FFR[-1]:.1f}%", c=BLUE, w=600)
    else: c.text(e, c.Y(T93[-1]) + 1, f"Both rules {T93[-1]:.1f}%", c=RED, w=600); c.text(e, c.Y(FFR[-1]) + 9, f"Actual rate {FFR[-1]:.1f}%", c=BLUE, w=600)
    c.text(c.X(xs[4]) + 10, c.Y(T99[4]) - 1, "1999 rule (dashed)", c=RED); c.text(c.X(xs[4]) + (6 if sm else 0), c.Y(T93[4]) + (50 if sm else 34), "1993 rule", "middle", RED)
    c.hover(xs, (("1993 rule", T93), ("1999 rule", T99), ("actual rate", FFR)), lambda i: f"Q{(i + 2) % 4 + 1} {2021 + (i + 2) // 4}"); return c

if __name__ == "__main__":
    p = "fed-challenge.html"; t = open(p).read()
    for k, f, ti in (("bullseye", bullseye, f"Unemployment and inflation in August 2025 and August 2026 against the two goals"), ("inflation", inflation, "Inflation in the US since 2019, all prices and core, against the 2% goal"), ("taylor", taylor, "Federal funds rate and the rates suggested by two Taylor rules since 2021")):
        t, n = re.subn(rf"(<!-- {k} -->).*?(<!-- /{k} -->)", lambda m: m[1] + both(f, ti) + m[2], t, flags=re.S); assert n == 1, k
    open(p, "w").write(t)
    m = lambda i: f"{MON[i % 12]} {2019 + i // 12}"
    print("head", f"{HEAD[79]:.2f} {HEAD[-1]:.2f} max2026 {max(HEAD[84:]):.2f} {m(HEAD.index(max(HEAD[84:])))} peak {max(HEAD):.2f} {m(HEAD.index(max(HEAD)))}")
    print("core", f"{COREY[-1]:.2f} peak {max(COREY):.2f}", "3m ann", f"{100*((CORE[-1]/CORE[-4])**4-1):.2f}", "6m", f"{100*((CORE[-1]/CORE[-7])**2-1):.2f}", "low headline since", f"{min(HEAD[60:]):.2f} {m(HEAD.index(min(HEAD[60:])))}")
    print("taylor", [f"{v[-1]:.2f}" for v in (T93, T99, FFR)])
