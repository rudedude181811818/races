// The course print page: reading watch files, what goes on the print, and the PDF (assets/tool-print-draw.js). The browser part is tests/browser/courseprint.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync, deflateRawSync } from "node:zlib";
import "../assets/tool-print-font.js"; import "../assets/tool-print-draw.js";
const P = globalThis.MSPrint, T0 = Date.UTC(2026, 5, 20, 12) / 1000, iso = (t) => new Date(t * 1000).toISOString();
const gpx = (pts, name = "Sam &amp; Kim&#39;s 100") => `<?xml version="1.0"?><gpx version="1.1"><metadata><name>no</name></metadata><trk><name>${name}</name><trkseg>${pts.map((p) => `<trkpt lat="${p.lat}" lon="${p.lon}">${p.ele == null ? "" : `<ele>${p.ele}</ele>`}${p.t == null ? "" : `<time>${iso(p.t)}</time>`}<extensions><hr>140</hr></extensions></trkpt>`).join("\n")}</trkseg></trk></gpx>`;
const run = (n, hours, o = {}) => Array.from({ length: n }, (_, i) => ({ lat: +(39 + i * 1e-4).toFixed(6), lon: -106, ele: 1000 + (i % 200 < 100 ? i % 100 : 100 - i % 100), t: T0 + hours * 3600 * i / (n - 1), ...o }));
const blob = (x) => new Blob([x]);

test("GPX: name, distance, time, hours and the night, and nothing that says where it was", () => {
  const d = P.design(P.read(gpx(run(4000, 24))), "mi"); assert.equal(d.t.title, "Sam & Kim's 100"); assert.equal(d.t.date, "June 20, 2026"); assert.equal(d.t.time, "24:00"); assert.equal(d.t.dist, "27.6 mi"); assert.equal(d.h.length, 23); assert.equal(d.n.length, 1);
  assert.match(d.t.dark, /^(8:5|9:0)\d$/, "a June night at 39 degrees north, sunset to sunrise"); assert.equal(d.p.length, 321); assert.ok(!/106|39\.0/.test(JSON.stringify({ ...d, raw: 0, p: 0, r: 0, h: 0, n: 0 })));
  assert.ok(d.r.every((v) => Number.isInteger(v) && v >= 0 && v <= 10000)); assert.ok(d.r.length <= 4000);
});
test("other ways to write a track: single quotes, lon first, prefixes, empty points, a planned route, TCX", () => {
  const a = run(300, 3).map((p) => `<ns3:trkpt lon='${p.lon}' lat='${p.lat}'/>`).join(""), d = P.design(P.read(`<ns3:gpx >${a}</ns3:gpx>`), "km"); assert.equal(d.h.length, 0); assert.equal(d.t.time, ""); assert.equal(d.t.climb, ""); assert.equal(d.p.length, 0); assert.match(d.t.dist, /km$/); P.draw(d);
  assert.equal(P.read(`<gpx ><rte><rtept lat="1" lon="2"></rtept></rte></gpx>`).pts.length, 1);
  const tcx = `<TrainingCenterDatabase>${run(300, 3).map((p) => `<Trackpoint><Time>${iso(p.t)}</Time><Position><LatitudeDegrees>${p.lat}</LatitudeDegrees><LongitudeDegrees>${p.lon}</LongitudeDegrees></Position><AltitudeMeters>${p.ele}</AltitudeMeters></Trackpoint>`).join("")}<Trackpoint><Time>x</Time></Trackpoint></TrainingCenterDatabase>`;
  assert.equal(P.design(P.read(tcx), "mi").t.time, "3:00");
});
const fit = (n) => { const l = [Buffer.from([0x40, 0, 1, 0, 20, 4, 253, 4, 0x86, 0, 4, 0x85, 1, 4, 0x85, 2, 2, 0x84])], semi = (v) => Math.round(v * 2147483648 / 180);
  for (let i = 0; i < n; i++) { const b = Buffer.alloc(15); b.writeUInt32BE(T0 - 631065600 + i * 20, 1); b.writeInt32BE(i === 7 ? 0x7fffffff : semi(39 + i * 1e-4), 5); b.writeInt32BE(semi(-106), 9); b.writeUInt16BE((1000 + 500) * 5, 13); l.push(b); }
  const body = Buffer.concat(l), h = Buffer.alloc(14); h[0] = 14; h.writeUInt32LE(body.length, 4); h.write(".FIT", 8); return Buffer.concat([h, body, Buffer.alloc(2)]); };
const zip = (name, data) => { const raw = deflateRawSync(data), nm = Buffer.from(name), lh = Buffer.alloc(30), cd = Buffer.alloc(46), eo = Buffer.alloc(22); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(nm.length, 26); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(raw.length, 20); cd.writeUInt16LE(nm.length, 28); eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(1, 10); eo.writeUInt32LE(30 + nm.length + raw.length, 16); return Buffer.concat([lh, nm, raw, cd, nm, eo]); };
test("FIT, packed FIT from Strava, the zip from Garmin; a zip without a run says what to do", async () => {
  for (const b of [fit(3000), gzipSync(fit(3000)), zip("123_ACTIVITY.fit", fit(3000))]) { const r = await P.open(blob(b)); assert.equal(r.pts.length, 2999, "the point without a position is left out"); assert.equal(r.pts[0].t, T0); assert.ok(Math.abs(r.pts[100].lat - 39.0101) < 1e-6 && r.pts[0].ele === 1000); }
  assert.equal((await P.open(blob(gpx(run(50, 2))))).pts.length, 50); await assert.rejects(P.open(blob(zip("photo.jpg", Buffer.from("x")))), /open it first/);
});
test("two files from a watch that died are joined in the right order", () => {
  const all = run(2000, 20), a = P.read(gpx(all.slice(0, 900))), b = P.read(gpx(all.slice(950))); assert.equal(P.design(P.join([b, a]), "mi").t.time, "20:00");
});
test("a GPS jump and standing still add no miles; jitter adds no climb", () => {
  const clean = run(2000, 10, { ele: 1000 }), dirty = clean.map((p, i) => ({ ...p, ele: 1000 + (i % 2 ? 3 : 0), ...(i === 500 ? { lat: 40.5 } : {}) })); dirty.splice(800, 0, ...Array.from({ length: 200 }, (_, i) => ({ ...clean[800], lat: clean[800].lat + (i % 2) * 1e-5, t: clean[800].t + i / 100 })));
  const a = P.design(P.read(gpx(clean)), "mi"), b = P.design(P.read(gpx(dirty)), "mi"); assert.ok(Math.abs(a.raw.m - b.raw.m) < 60, `${a.raw.m} ${b.raw.m}`); assert.equal(b.raw.up, 0);
});
test("no route, a walk to the mailbox, nonsense: a sentence for the runner", () => { for (const t of ["", "hello", "<gpx ></gpx>", gpx(run(5, 1)), gpx(run(60, 1))]) assert.throws(() => P.design(P.read(t), "mi"), /[.]$/); });
test("sunrise and sunset agree with the almanac for New York", () => { // June 20, 2026 sunset 8:31 PM, December 21, 2026 sunrise 7:17 AM
  for (const [t, up] of [["2026-06-21T00:26:00Z", true], ["2026-06-21T00:36:00Z", false], ["2026-12-21T12:12:00Z", false], ["2026-12-21T12:22:00Z", true]]) assert.equal(P.sun(Date.parse(t) / 1000, 40.71, -74.01) > -0.833, up, t);
});
test("a 200-mile race over three nights, a loop run 20 times, the far north and the date line all draw", () => {
  const p200 = P.design(P.read(gpx(run(9000, 75))), "mi"); assert.equal(p200.n.length, 3); assert.equal(p200.h.length, 74); P.draw(p200);
  const loops = Array.from({ length: 8000 }, (_, i) => ({ lat: 39 + 0.01 * Math.sin(i / 400 * 2 * Math.PI), lon: -106 + 0.01 * Math.cos(i / 400 * 2 * Math.PI), ele: 5, t: T0 + i * 10 })); P.draw(P.design(P.read(gpx(loops)), "mi"));
  assert.equal(P.design(P.read(gpx(run(3000, 20).map((p) => ({ ...p, lat: p.lat + 30 })))), "mi").n.length, 0, "midnight sun"); const line = P.design(P.read(gpx(run(3000, 20).map((p, i) => ({ ...p, lat: -17, lon: i < 1500 ? 179.85 + i * 1e-4 : -180 + (i - 1500) * 1e-4 })))), "km"); assert.ok(line.raw.m < 40000);
});
test("the print: every word fits, letters it doesn't have are named, the picture mark is not on the paid file", () => {
  const d = P.sample(); d.t = { title: "W".repeat(40), place: "W".repeat(50), date: "W".repeat(30), dist: "W".repeat(14), time: "W".repeat(14), climb: "W".repeat(14), dark: "W".repeat(14), line: "W".repeat(80) };
  for (const s of Object.keys(P.STYLES)) { d.s = s; for (const q of P.draw(d, "Made free at 100milesupply.com/print")) for (let i = 0, x = true; i < q.d.length; i++) if (typeof q.d[i] === "string") x = true; else { assert.ok(Number.isFinite(q.d[i]) && q.d[i] >= -1 && q.d[i] <= (x ? P.W : P.H) + 1, String(q.d[i])); x = !x; } }
  assert.deepEqual(P.missing("Zoë Łukasz 李 “ok”"), ["李"]); const s = P.sample(); assert.equal(P.draw(s, "x").length, P.draw(s).length + 1);
});
test("the PDF is one 18 x 24 inch page whose table of contents points at the right bytes", () => {
  const b = P.pdf(P.draw(P.sample())), s = Buffer.from(b).toString("latin1"), x = Number(s.match(/startxref\n(\d+)/)[1]); assert.ok(s.startsWith("%PDF-1.4")); assert.equal(s.slice(x, x + 4), "xref"); assert.match(s, /MediaBox\[0 0 1296 1728\]/); [...s.slice(x).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => assert.ok(s.startsWith(`${i + 1} 0 obj`, Number(m[1])))); assert.doesNotMatch(s, /NaN|Infinity|undefined/); assert.ok(b.length < 1e6);
  const len = Number(s.match(/<<\/Length (\d+)>>/)[1]), from = s.indexOf("stream\n") + 7; assert.equal(s.slice(from + len, from + len + 10), "\nendstream");
});
