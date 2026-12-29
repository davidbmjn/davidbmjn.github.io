import * as vault from "./vault.js";
import { commit } from "./github.js";
import { globe } from "./globe.js";
const $ = (s, r = document) => r.querySelector(s), FILE = "private/travel.json", photoPath = i => `private/${i}.bin`;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
let file = null, text = null, key, lock, data, editing = false, dirty = false, map, draft = null, cities;
const fresh = new Map(), gone = new Set(), urls = new Map();   // new photos, removed photos, decrypted pictures
const mem = { get: (s, k) => { try { return s.getItem(k); } catch { return null; } }, set: (s, k, v) => { try { v == null ? s.removeItem(k) : s.setItem(k, v); } catch { /* private mode */ } } };
const show = name => document.querySelectorAll("[data-view]").forEach(v => { v.hidden = v.dataset.view !== name; });
const say = (n, t) => { n.textContent = t; n.hidden = !t; };
const byName = () => [...data.places].sort((a, b) => a.name.localeCompare(b.name));

async function boot() {
  let r; try { r = await fetch(FILE, { cache: "no-cache" }); } catch { return show("offline"); }
  if (r.status === 404) return show("setup"); if (!r.ok) return show("offline");
  text = await r.text(); file = JSON.parse(text); lock = file.lock;
  const s = mem.get(sessionStorage, "travel-key");
  if (s) try { key = await vault.restore(s); data = await vault.read(key, file); return enter(); } catch { mem.set(sessionStorage, "travel-key", null); }
  show("lock"); $("#password").focus();
}
$("#lock").addEventListener("submit", async e => {
  e.preventDefault(); const b = $("#lock button"), m = $("#lock .error"); say(m, ""); b.disabled = true; b.textContent = "Opening";
  try { key = await vault.unlock($("#password").value, file); data = await vault.read(key, file); $("#password").value = ""; await enter(); }
  catch { say(m, "That password doesn't match. Check capital letters and try again."); $("#password").select(); }
  b.disabled = false; b.textContent = "Open";
});
$("#setup").addEventListener("submit", async e => {
  e.preventDefault(); const a = $("#new1").value, m = $("#setup .error");
  if (a.length < 14) return say(m, "Use at least 14 characters, for example four random words."); if (a !== $("#new2").value) return say(m, "The two passwords are different. Type them again.");
  const b = $("#setup button"); b.disabled = true; ({ key, lock } = await vault.create(a)); data = { places: [] }; $("#new1").value = $("#new2").value = ""; b.disabled = false; dirty = true; await enter(); setEdit(true);
});
async function enter() {
  mem.set(sessionStorage, "travel-key", await vault.keep(key)); show("map");
  map ||= globe($("#globe"), ll => { if (draft) place(ll[1], ll[0]); }); map.set(data.places); map.home(); route();
}
$("#lockup").addEventListener("click", () => { if (dirty && !confirm("You have changes that are not saved yet. Lock anyway?")) return; dirty = false; mem.set(sessionStorage, "travel-key", null); history.replaceState(null, "", location.pathname); location.reload(); });

function route() {
  if (!data) return; const id = location.hash.slice(2), p = data.places.find(q => q.id === id);
  if (p) { closeForm(); show("place"); drawPlace(p); scrollTo(0, 0); } else { show("map"); drawMap(); }
}
addEventListener("hashchange", route);
function drawMap() {
  map.set(byName()); $("#places").replaceChildren(...byName().map(p => el("li", {}, el("a", { href: "#/" + p.id, textContent: p.name }), p.when ? el("span", { className: "soft", textContent: " " + p.when }) : null)));
  $("#none").hidden = !!data.places.length; bar();
}
function bar() { document.querySelectorAll(".edit-only").forEach(e => { e.hidden = !editing; }); $("#edit").textContent = editing ? "Stop editing" : "Edit"; $("#savebar").hidden = !dirty; }
function setEdit(on) { editing = on; if (!on) closeForm(); route(); }
$("#edit").addEventListener("click", () => setEdit(!editing));

async function picture(ph) {                      // decrypts a photo once and keeps it for this visit
  if (!urls.has(ph.id)) urls.set(ph.id, (async () => {
    const b = fresh.get(ph.id) || await fetch(photoPath(ph.id)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    return URL.createObjectURL(new Blob([await vault.open(key, b)], { type: ph.type }));
  })()); try { return await urls.get(ph.id); } catch (e) { urls.delete(ph.id); throw e; }
}
function photo(ph, extra) {
  const i = el("img", { alt: ph.caption || "", width: ph.w, height: ph.h }), f = el("figure", {}, i, ph.caption && !extra ? el("figcaption", { textContent: ph.caption }) : null, extra);
  picture(ph).then(u => { i.src = u; }).catch(() => { i.replaceWith(el("p", { className: "soft", textContent: "This photo isn't online yet. Reload in a minute." })); }); return f;
}
function drawPlace(p) {
  bar(); $("#p-name").textContent = p.name; const f = $("#facts"); f.replaceChildren();
  for (const [k, v] of [["When", p.when], ["With", p.who]]) if (v) f.append(el("dt", { textContent: k }), el("dd", { textContent: v }));
  $("#p-text").replaceChildren(...(p.text || "").split(/\n\s*\n/).filter(Boolean).map(t => el("p", { textContent: t }))); $("#photos").replaceChildren(...p.photos.map(x => photo(x)));
  $("#p-edit").onclick = () => { location.hash = ""; setTimeout(() => openForm(p), 0); };
}

// ---- editing ----
$("#add").addEventListener("click", () => openForm(null));
function openForm(p) {
  editing = true; draft = p ? structuredClone(p) : { id: vault.id(), name: "", country: "", lat: null, lon: null, when: "", who: "", text: "", photos: [] }; draft.isNew = !p; bar();
  const f = $("#form"); f.hidden = false; $("#f-title").textContent = p ? `Edit ${p.name}` : "Add a place"; for (const k of ["name", "when", "who", "text"]) f.elements[k].value = draft[k]; say($("#form .error"), ""); $("#remove").hidden = !p;
  map.pick(draft.lat == null ? null : [draft.lon, draft.lat]); if (draft.lat != null) map.fly(draft.lon, draft.lat); where(); thumbs(); $("#hits").replaceChildren(); $("#nohit").hidden = true; $("#add").hidden = true; f.scrollIntoView({ block: "nearest" }); f.elements.name.focus({ preventScroll: true });
  cities ||= fetch("data/cities.json").then(r => r.json()).then(c => c.map(x => [...x, plain(x[0])])).catch(() => { cities = null; return []; });
}
function closeForm() { if (!draft) return; draft = null; $("#form").hidden = true; $("#add").hidden = false; map.pick(null); }
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").toLowerCase(), region = new Intl.DisplayNames(["en"], { type: "region" });
const where = () => { $("#where").textContent = draft.lat == null ? "No position yet. Choose a suggestion or click the globe." : `Position: ${Math.abs(draft.lat).toFixed(2)}° ${draft.lat < 0 ? "S" : "N"}, ${Math.abs(draft.lon).toFixed(2)}° ${draft.lon < 0 ? "W" : "E"}. Click the globe to move it.`; };
function place(lat, lon, fly) { draft.lat = +lat.toFixed(3); draft.lon = +lon.toFixed(3); map.pick([draft.lon, draft.lat]); if (fly) map.fly(lon, lat, 4); where(); }
const STATES = Object.fromEntries("AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming".split("|").map(s => [s.slice(0, 2), s.slice(3)]));
const german = new Intl.DisplayNames(["de"], { type: "region" }), area = new Map();
const areaOf = c => { const k = c[1] + c[4]; if (!area.has(k)) area.set(k, [c[4], STATES[c[4]], c[1], region.of(c[1]), german.of(c[1]), c[1] === "US" ? "usa" : c[1] === "GB" ? "uk england scotland wales" : ""].filter(Boolean).flatMap(s => plain(s).split(/[\s-]+/))); return area.get(k); };
/** "jackson wyoming", "jackson, wy" and "jackson usa" all work: words after the name may be a state or country. */
function search(list, input) {
  const words = plain(input).split(/[\s,]+/).filter(Boolean), full = words.join(" "), exact = [], starts = [], within = [];
  if (full.length < 2) return [];
  for (const c of list) {
    const n = c[5].replace(/,/g, "");
    if (n === full) { exact.push(c); continue; } if (n.startsWith(full)) { starts.push(c); continue; }
    for (let i = words.length - 1; i > 0; i--) { const name = words.slice(0, i).join(" "); if ((n === name || (i === 1 ? n.split(" ")[0] === name : n.startsWith(name))) && words.slice(i).every(w => areaOf(c).some(a => a.startsWith(w)))) { within.push(c); break; } }
  }
  return [...exact, ...starts, ...within].slice(0, 12);
}
$("#form").elements.name.addEventListener("input", async e => {
  const q = e.target.value, list = await cities || []; if (!draft || q !== e.target.value) return; let found = search(list, q); if (!found.length) found = search(list, plain(q).replace(/([aou])e/g, "$1"));   // Muenster finds Münster
  $("#nohit").hidden = !!found.length || plain(q.trim()).length < 3 || !list.length;
  $("#hits").replaceChildren(...found.map(c => { const b = el("button", { type: "button", textContent: [c[0], STATES[c[4]] || c[4], region.of(c[1])].filter(Boolean).join(", ") }); b.onclick = () => { e.target.value = c[0]; $("#hits").replaceChildren(); place(c[2], c[3], true); $("#form").elements.when.focus(); }; return el("li", {}, b); }));
});
async function shrink(f) {                        // redrawing also removes the location stored in the photo
  const bmp = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k), c = el("canvas", { width: w, height: h });
  c.getContext("2d").drawImage(bmp, 0, 0, w, h); bmp.close(); const b = await new Promise(ok => c.toBlob(ok, "image/jpeg", .82)); return { bytes: await b.arrayBuffer(), type: b.type, w, h };
}
$("#files").addEventListener("change", async e => {
  const m = $("#form .error"), bad = [], d = draft; say(m, ""); const n = [...e.target.files]; e.target.value = "";
  for (const [i, f] of n.entries()) { say($("#busy"), `Preparing photo ${i + 1} of ${n.length}`); try { const s = await shrink(f), i2 = vault.id(); fresh.set(i2, await vault.seal(key, s.bytes)); d.photos.push({ id: i2, type: s.type, w: s.w, h: s.h, caption: "" }); if (d === draft) thumbs(); } catch { bad.push(f.name); } }
  say($("#busy"), ""); if (bad.length) say(m, `This browser can't read ${bad.join(", ")}. Export as JPEG and add again.`);
});
function thumbs() {
  $("#thumbs").replaceChildren(...draft.photos.map((ph, i) => {
    const cap = el("input", { value: ph.caption, placeholder: "Caption (optional)" }); cap.setAttribute("aria-label", `Caption for photo ${i + 1}`); cap.oninput = () => { ph.caption = cap.value; };
    const up = el("button", { type: "button", textContent: "Move forward", disabled: !i }); up.onclick = () => { draft.photos.splice(i - 1, 0, draft.photos.splice(i, 1)[0]); thumbs(); };
    const x = el("button", { type: "button", textContent: "Remove" }); x.onclick = () => { draft.photos.splice(i, 1); thumbs(); }; return photo(ph, el("div", {}, cap, up, x));
  }));
}
$("#form").addEventListener("submit", e => {
  e.preventDefault(); const f = e.target, m = $("#form .error"); for (const k of ["name", "when", "who", "text"]) draft[k] = f.elements[k].value.trim();
  if (!draft.name) return say(m, "Give the place a name."); if (draft.lat == null) return say(m, "Choose a suggestion below the name or click the globe to set the position.");
  const old = data.places.findIndex(p => p.id === draft.id); if (old >= 0) for (const ph of data.places[old].photos) if (!draft.photos.some(q => q.id === ph.id)) drop(ph);
  const { isNew, ...p } = draft; if (old >= 0) data.places[old] = p; else data.places.push(p); dirty = true; closeForm(); drawMap(); map.fly(p.lon, p.lat);
});
const drop = ph => { if (!fresh.delete(ph.id)) gone.add(ph.id); };
$("#cancel").addEventListener("click", closeForm);
$("#remove").addEventListener("click", () => { if (!confirm(`Remove ${draft.name} and its photos?`)) return; const p = data.places.find(q => q.id === draft.id); p.photos.forEach(drop); data.places = data.places.filter(q => q !== p); dirty = true; closeForm(); drawMap(); });

// ---- saving ----
const status = t => say($("#status"), t);
async function save(token) {
  const used = new Set(data.places.flatMap(p => p.photos.map(x => x.id))), next = await vault.write(key, lock, data), files = [[FILE, btoa(next)]];
  for (const [i, b] of fresh) if (used.has(i)) files.push([photoPath(i), vault.b64(b)]);
  $("#save").disabled = true; status("Saving");
  try {
    await commit(token, files, [...gone].map(photoPath), text); text = next; file = JSON.parse(next); gone.clear(); dirty = false; bar(); status("Saved. Other visitors see it in about a minute."); return true;
  } catch (e) {
    if (e.conflict) status("Someone saved a newer version from another device. Reload the page, then make your change again.");
    else if (e.status === 401 || e.status === 403 || e.status === 404) { mem.set(localStorage, "travel-token", null); mem.set(sessionStorage, "travel-token", null); $("#token").hidden = false; status("GitHub refused the access key. It may have expired, or it lacks write access to this repository. Create a new one below."); }
    else status("Couldn't reach GitHub. Your changes are still here, so check the connection and save again.");
  } finally { $("#save").disabled = false; }
}
$("#save").addEventListener("click", () => { const t = mem.get(localStorage, "travel-token") || mem.get(sessionStorage, "travel-token"); if (t) save(t); else { $("#token").hidden = false; $("#token input").focus(); } });
$("#token").addEventListener("submit", async e => { e.preventDefault(); const t = $("#tok").value.trim(); if (!t) return; $("#tok").value = ""; $("#token").hidden = true; if (await save(t)) mem.set($("#remember").checked ? localStorage : sessionStorage, "travel-token", t); });
addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); });
$("#in").onclick = () => map.zoom(1.7); $("#out").onclick = () => map.zoom(1 / 1.7);
$("#globe canvas").addEventListener("keydown", e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); map.turn(...d); } else if (e.key === "+" || e.key === "-") map.zoom(e.key === "+" ? 1.7 : 1 / 1.7); });
boot();
