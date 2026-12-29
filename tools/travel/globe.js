import { geoOrthographic, geoPath, geoDistance, geoGraticule10, geoInterpolate } from "d3-geo";
import { feature, mesh } from "topojson-client";
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export function globe(box, onPick) {
  const cv = box.querySelector("canvas"), g = cv.getContext("2d"), pins = box.querySelector(".pins"), pr = geoOrthographic().clipAngle(90).precision(.4), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let coarse, fine, size = 0, zoom = 1, places = [], moving = false, raf = 0, still = 0, flight = 0, picked = null; pr.rotate([-8, -38, 0]);
  const parse = w => ({ land: feature(w, w.objects.land), borders: mesh(w, w.objects.countries, (a, b) => a !== b) });
  fetch("data/countries-110m.json").then(r => r.json()).then(w => { coarse = parse(w); draw(); return fetch("data/countries-50m.json"); }).then(r => r.json()).then(w => { fine = parse(w); draw(); });
  function paint() {
    raf = 0; if (!size) return; const d = devicePixelRatio || 1, map = moving ? coarse : fine || coarse, p = geoPath(pr, g);
    pr.translate([size / 2, size / 2]).scale((size / 2 - 1) * zoom); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, size, size);
    g.beginPath(); p({ type: "Sphere" }); g.fillStyle = "#f3eee1"; g.fill();
    g.beginPath(); p(geoGraticule10()); g.strokeStyle = css("--line"); g.lineWidth = .6; g.stroke();
    if (map) { g.beginPath(); p(map.land); g.fillStyle = css("--blue"); g.fill(); g.beginPath(); p(map.borders); g.strokeStyle = "rgba(251,248,240,.55)"; g.lineWidth = .7; g.stroke(); }
    if (zoom === 1) { g.beginPath(); p({ type: "Sphere" }); g.strokeStyle = css("--blue"); g.lineWidth = 1.5; g.stroke(); }
    label();
  }
  const draw = () => { raf ||= requestAnimationFrame(paint); };
  function label() {                              // names give way to each other, markers never do
    const c = pr.invert([size / 2, size / 2]), taken = [], el = [...pins.children];
    const at = places.map((q, i) => ({ i, xy: pr([q.lon, q.lat]), far: geoDistance([q.lon, q.lat], c) })).sort((a, b) => a.far - b.far);
    for (const { i, xy, far } of at) {
      const e = el[i], out = far > 1.5 || Math.hypot(xy[0] - size / 2, xy[1] - size / 2) > size / 2 - 6; e.hidden = out; if (out) continue;
      e.style.transform = `translate(${xy[0].toFixed(1)}px,${xy[1].toFixed(1)}px)`; const w = (e.dataset.w ||= e.lastChild.offsetWidth || 60) * 1, left = xy[0] > size * .62;
      const b = left ? [xy[0] - 14 - w, xy[1] - 13, xy[0] + 10, xy[1] + 13] : [xy[0] - 10, xy[1] - 13, xy[0] + 14 + w, xy[1] + 13], hit = taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
      e.classList.toggle("left", left); e.classList.toggle("mute", hit); taken.push(hit ? [xy[0] - 8, xy[1] - 8, xy[0] + 8, xy[1] + 8] : b);
    }
    const p = box.querySelector(".pick"); p.hidden = !picked || geoDistance(picked, c) > 1.5; if (picked) { const xy = pr(picked); p.style.transform = `translate(${xy[0]}px,${xy[1]}px)`; }
  }
  const settle = () => { clearTimeout(still); moving = true; still = setTimeout(() => { moving = false; draw(); }, 180); draw(); };
  const setZoom = z => { zoom = Math.max(1, Math.min(24, z)); settle(); };
  const pt = new Map(); let start = null;
  cv.addEventListener("pointerdown", e => { cancelAnimationFrame(flight); cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); start = pt.size === 1 ? [e.clientX, e.clientY] : null; });
  cv.addEventListener("pointermove", e => {
    const a = pt.get(e.pointerId); if (!a) return; const n = [e.clientX, e.clientY];
    if (pt.size === 2) { const o = [...pt.entries()].find(([k]) => k !== e.pointerId)[1], d = q => Math.hypot(q[0] - o[0], q[1] - o[1]); if (d(a)) setZoom(zoom * d(n) / d(a)); }
    else { const k = 57.3 / pr.scale(), r = pr.rotate(); pr.rotate([r[0] + (n[0] - a[0]) * k, Math.max(-89, Math.min(89, r[1] - (n[1] - a[1]) * k)), 0]); settle(); }
    pt.set(e.pointerId, n);
  });
  const up = e => {
    if (start && pt.size === 1 && e.type === "pointerup" && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 5) {
      const r = cv.getBoundingClientRect(), xy = [e.clientX - r.left, e.clientY - r.top], ll = pr.invert(xy), back = ll && pr(ll); if (back && Math.hypot(back[0] - xy[0], back[1] - xy[1]) < 2) onPick(ll);
    } pt.delete(e.pointerId);
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * .01)); }, { passive: false });
  new ResizeObserver(() => { size = box.clientWidth; const d = devicePixelRatio || 1; cv.width = cv.height = Math.round(size * d); draw(); }).observe(box);
  const near = () => { const c = pr.invert([size / 2, size / 2]); return places.map(q => [geoDistance([q.lon, q.lat], c), q]).sort((a, b) => a[0] - b[0])[0]; };
  const api = {
    // Zooming in must not lose the places: if none would stay in view, move to the nearest one that is.
    zoom: f => { const n = f > 1 && size && near(), z = Math.min(24, zoom * f); if (n && n[0] < Math.asin(Math.min(1, 1 / zoom)) && n[0] > .85 * Math.asin(1 / z)) api.fly(n[1].lon, n[1].lat, z); else setZoom(zoom * f); },
    home: () => { const v = [0, 0, 0], d = Math.PI / 180; for (const q of places) { v[0] += Math.cos(q.lat * d) * Math.cos(q.lon * d); v[1] += Math.cos(q.lat * d) * Math.sin(q.lon * d); v[2] += Math.sin(q.lat * d); } if (places.length) { pr.rotate([-Math.atan2(v[1], v[0]) / d, -Math.atan2(v[2], Math.hypot(v[0], v[1])) / d * .8, 0]); draw(); } }, pick: ll => { picked = ll; draw(); },
    turn: (x, y) => { const r = pr.rotate(), k = 15 / zoom; pr.rotate([r[0] - x * k, Math.max(-89, Math.min(89, r[1] - y * k)), 0]); settle(); },
    set: list => { places = list; pins.replaceChildren(...list.map(q => { const a = document.createElement("a"), s = document.createElement("span"); a.href = "#/" + q.id; s.textContent = q.name; a.append(document.createElement("i"), s); return a; })); draw(); },
    fly: (lon, lat, z) => {
      cancelAnimationFrame(flight); const r = pr.rotate(), go = geoInterpolate([-r[0], -r[1]], [lon, lat]), z0 = zoom, z1 = z || zoom, t0 = performance.now(), ms = calm ? 1 : 900;
      const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)), q = k * k * (3 - 2 * k), c = go(q); pr.rotate([-c[0], -c[1], 0]); setZoom(z0 * (z1 / z0) ** q); if (k < 1) flight = requestAnimationFrame(step); }; flight = requestAnimationFrame(step);
    }
  };
  return api;
}
