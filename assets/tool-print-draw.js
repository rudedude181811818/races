/* Course prints (/races/course-print/): reads a watch file, turns it into a design and draws it. Used by the page and by tests/courseprint.test.mjs.
   The design holds a shape and typed words only: no map position, no clock times, nothing about where the runner lives.
   One list of outlines goes to the screen (paint) and into the PDF (pdf), so what people see is what they print. */
(function (g) {
"use strict";
var W = 1296, H = 1728, R = 6371000, RAD = Math.PI / 180; // 18 x 24 inches in points

/* ---------- reading the file ---------- */
function num(s) { var n = parseFloat(s); return isFinite(n) ? n : null; }
function when(s) { var t = Date.parse(String(s || "").trim()); return isNaN(t) ? null : t / 1000; }
function plain(s) { return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (_, n) { return n < 65536 ? String.fromCharCode(n) : ""; }).replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); }
function read(text) {
  var pts = [], m, name = "", re;
  if (/<(?:\w+:)?gpx[\s>]/i.test(text)) {
    var tag = /<(?:\w+:)?trkpt\b/.test(text) ? "trkpt" : "rtept";
    re = new RegExp("<(?:\\w+:)?" + tag + "\\b([^>]*?)(?:/>|>([\\s\\S]*?)</(?:\\w+:)?" + tag + ">)", "g");
    while ((m = re.exec(text))) {
      var la = /\blat\s*=\s*["']([^"']+)/.exec(m[1]), lo = /\blon\s*=\s*["']([^"']+)/.exec(m[1]), b = m[2] || "", e = /<(?:\w+:)?ele>([^<]+)/.exec(b), t = /<(?:\w+:)?time>([^<]+)/.exec(b);
      if (la && lo) pts.push({ lat: num(la[1]), lon: num(lo[1]), ele: e ? num(e[1]) : null, t: t ? when(t[1]) : null });
    }
    m = /<(?:\w+:)?(?:trk|rte)>[\s\S]{0,2000}?<(?:\w+:)?name>([\s\S]*?)<\/(?:\w+:)?name>/.exec(text); if (m) name = plain(m[1]);
  } else if (/<(?:\w+:)?TrainingCenterDatabase/.test(text)) {
    re = /<(?:\w+:)?Trackpoint\b[^>]*>([\s\S]*?)<\/(?:\w+:)?Trackpoint>/g;
    while ((m = re.exec(text))) {
      var p = m[1], a = /LatitudeDegrees>([^<]+)/.exec(p), o = /LongitudeDegrees>([^<]+)/.exec(p), z = /AltitudeMeters>([^<]+)/.exec(p), c = /<(?:\w+:)?Time>([^<]+)/.exec(p);
      if (a && o) pts.push({ lat: num(a[1]), lon: num(o[1]), ele: z ? num(z[1]) : null, t: c ? when(c[1]) : null });
    }
  }
  return { name: name, pts: pts.filter(function (p) { return p.lat != null && p.lon != null && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && !(p.lat === 0 && p.lon === 0); }) };
}
/* FIT, the file watches write themselves: only the "record" messages (20) matter: place, height, time. */
function readFit(buf) {
  var v = new DataView(buf), o = v.getUint8(0), end = Math.min(v.byteLength, o + v.getUint32(4, true)), kinds = {}, pts = [], last = 0;
  while (o < end) {
    var h = v.getUint8(o++), squeezed = h & 128, id = squeezed ? h >> 5 & 3 : h & 15, i;
    if (!squeezed && h & 64) { // what the next messages of this kind look like
      var le = v.getUint8(o + 1) === 0, k = { le: le, num: v.getUint16(o + 2, le), f: [], len: 0 }, n = v.getUint8(o + 4); o += 5;
      for (i = 0; i < n; i++, o += 3) { k.f.push([v.getUint8(o), k.len, v.getUint8(o + 1)]); k.len += v.getUint8(o + 1); }
      if (h & 32) { n = v.getUint8(o++); for (i = 0; i < n; i++, o += 3) k.len += v.getUint8(o + 1); }
      kinds[id] = k; continue;
    }
    var m = kinds[id]; if (!m) throw new Error("bad fit"); if (o + m.len > end) break; var got = {};
    m.f.forEach(function (q) { var at = o + q[1]; if (q[0] === 253 && q[2] === 4) last = v.getUint32(at, m.le); else if (m.num === 20) { if (q[0] < 2 && q[2] === 4) got[q[0]] = v.getInt32(at, m.le); if (q[0] === 2 && q[2] === 2) got.a = v.getUint16(at, m.le); if (q[0] === 78 && q[2] === 4) got.b = v.getUint32(at, m.le); } });
    if (squeezed) { var x = h & 31; last = (last & ~31) + x + (x < (last & 31) ? 32 : 0) >>> 0; }
    if (m.num === 20 && got[0] != null && got[1] != null && got[0] !== 0x7fffffff && got[1] !== 0x7fffffff) { var e = got.b != null && got.b !== 0xffffffff ? got.b : got.a != null && got.a !== 0xffff ? got.a : null; pts.push({ lat: got[0] * 180 / 2147483648, lon: got[1] * 180 / 2147483648, ele: e == null ? null : e / 5 - 500, t: last ? last + 631065600 : null }); }
    o += m.len;
  }
  return { name: "", pts: pts.filter(function (p) { return Math.abs(p.lat) <= 90 && !(p.lat === 0 && p.lon === 0); }) };
}
/* Garmin hands out the watch's own file in a zip: the first run file in it. */
function unzip(b) {
  var v = new DataView(b), u = new Uint8Array(b), i = b.byteLength - 22, no = function () { return new Error("That is a zip folder. Please open it first, then pick the file inside."); };
  while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--; if (i < 0 || typeof DecompressionStream === "undefined") throw no();
  for (var n = v.getUint16(i + 10, true), o = v.getUint32(i + 16, true); n--; ) {
    var how = v.getUint16(o + 10, true), size = v.getUint32(o + 20, true), nl = v.getUint16(o + 28, true), at = v.getUint32(o + 42, true), name = new TextDecoder().decode(u.subarray(o + 46, o + 46 + nl));
    if (/\.(fit|gpx|tcx)$/i.test(name) && !/^__MACOSX/.test(name)) { var from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), part = b.slice(from, from + size); return how === 0 ? part : new Response(new Blob([part]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer(); }
    o += 46 + nl + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  } throw no();
}
/* Any file a runner can have. Strava hands out the watch's own file packed (.fit.gz). */
function open(file) {
  return file.arrayBuffer().then(function (b) { var u = new Uint8Array(b);
    if (u[0] === 31 && u[1] === 139) { if (typeof DecompressionStream === "undefined") throw new Error("That file is packed. Please unpack it first, then pick the file inside."); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }
    if (u[0] === 80 && u[1] === 75) return unzip(b); return b;
  }).then(function (b) { var u = new Uint8Array(b); if (u.length > 14 && String.fromCharCode(u[8], u[9], u[10], u[11]) === ".FIT") return readFit(b); return read(new TextDecoder().decode(u)); });
}
/* A watch that died in the night leaves two files: put them in order by time. */
function join(files) {
  var l = files.filter(function (f) { return f.pts.length; });
  if (l.every(function (f) { return f.pts[0].t != null; })) l.sort(function (a, b) { return a.pts[0].t - b.pts[0].t; });
  return { name: (l[0] || {}).name || "", pts: [].concat.apply([], l.map(function (f) { return f.pts; })) };
}

/* ---------- numbers ---------- */
function gap(a, b) { var l = b.lon - a.lon; if (l > 180) l -= 360; if (l < -180) l += 360; var x = l * RAD * Math.cos((a.lat + b.lat) / 2 * RAD), y = (b.lat - a.lat) * RAD; return Math.sqrt(x * x + y * y) * R; }
/* Height of the sun in degrees (the low-precision formula of the Astronomical Almanac, good to a minute or so of sunrise). */
function sun(t, lat, lon) {
  var n = t / 86400 - 10957.5, L = (280.46 + 0.9856474 * n) % 360, G = (357.528 + 0.9856003 * n) * RAD, l = (L + 1.915 * Math.sin(G) + 0.02 * Math.sin(2 * G)) * RAD, e = (23.439 - 4e-7 * n) * RAD;
  var ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), gst = (18.697374558 + 24.06570982441908 * n) % 24, ha = gst * 15 * RAD + lon * RAD - ra;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(ha)) / RAD;
}
function thin(p, max) { // Douglas-Peucker with the coarseness that leaves at most max points; pinned points stay
  var n = p.length, tol = 1, keep, count;
  do {
    keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; count = 2; var from = 0, st = [];
    for (var i = 1; i < n; i++) if (p[i].pin || i === n - 1) { if (!keep[i]) { keep[i] = 1; count++; } st.push([from, i]); from = i; }
    while (st.length) {
      var s = st.pop(), a = p[s[0]], b = p[s[1]], dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy, far = 0, at = -1;
      for (var j = s[0] + 1; j < s[1]; j++) { var q = p[j], u = len ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / len)) : 0, ex = q.x - a.x - u * dx, ey = q.y - a.y - u * dy, d = ex * ex + ey * ey; if (d > far) { far = d; at = j; } }
      if (far > tol * tol) { keep[at] = 1; count++; st.push([s[0], at], [at, s[1]]); }
    }
    tol *= 1.5;
  } while (count > max && tol < 1e4);
  return p.filter(function (_, k) { return keep[k]; });
}
function clock(s) { var m = Math.round(s / 60); return Math.floor(m / 60) + ":" + ("0" + m % 60).slice(-2); }
function comma(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ","); }
function lengthText(m, u) { var v = u === "km" ? m / 1000 : m / 1609.344; return (Math.round(v * 10) / 10) + (u === "km" ? " km" : " mi"); }
function climbText(m, u) { if (Math.round(u === "km" ? m : m * 3.28084) < 1) return ""; return u === "km" ? comma(m) + " m" : comma(m * 3.28084) + " ft"; }
var MONTHS = "January February March April May June July August September October November December".split(" ");

/* From the watch's points to the design. Throws a sentence for the runner when there is nothing to draw. */
function design(raw, units) {
  var all = raw.pts, p = [], last = null, i;
  for (i = 0; i < all.length; i++) {
    var q = all[i]; if (last) { var d = gap(last, q), dt = q.t != null && last.t != null ? q.t - last.t : null; if (d < 5 && i < all.length - 1) continue; if (dt != null && dt < 0) continue; if (dt != null && dt < 60 && d / Math.max(dt, 1) > 15) continue; }
    p.push(last = { lat: q.lat, lon: q.lon, ele: q.ele, t: q.t });
  }
  if (p.length < 20) throw new Error("There is no route in that file. It needs to be the run itself, a GPX, FIT or TCX file from your watch or Strava.");
  var dist = 0, k = Math.cos(p[0].lat * RAD), lo0 = p[0].lon;
  p.forEach(function (a, n) { if (n) dist += gap(p[n - 1], a); a.d = dist; var dl = a.lon - lo0; if (dl > 180) dl -= 360; if (dl < -180) dl += 360; a.x = dl * RAD * k * R; a.y = a.lat * RAD * R; });
  if (dist < 1000) throw new Error("That file is shorter than a kilometer. Pick the file of your race.");
  var timed = p[0].t != null && p[p.length - 1].t != null && p[p.length - 1].t - p[0].t > 600, secs = timed ? p[p.length - 1].t - p[0].t : 0, runs = [], dark = 0;
  if (secs > 14 * 86400) { timed = false; secs = 0; }
  if (timed) { // stretches after sunset; a flicker under five minutes at the edge of the day is not one
    var t = p[0].t; p.forEach(function (a) { if (a.t == null) a.t = t; t = a.t; a.n = sun(a.t, a.lat, a.lon) < -0.833; });
    for (i = 0; i < p.length; i++) if (p[i].n) { var s = i; while (i < p.length - 1 && p[i + 1].n) i++; if (p[i].t - p[s].t >= 300) { runs.push([s, i]); dark += p[i].t - p[s].t; p[s].pin = p[i].pin = true; } }
  }
  // climbing: only rises of more than 5 m count, or the watch's jitter would add thousands of feet
  var hasEle = p.filter(function (a) { return a.ele != null; }).length > p.length * 0.8, gain = 0, prof = [];
  if (hasEle) {
    var e = p[0].ele, low; p.forEach(function (a) { if (a.ele == null) a.ele = e; e = a.ele; }); low = p[0].ele;
    p.forEach(function (a) { if (a.ele > low + 5) { gain += a.ele - low; low = a.ele; } else if (a.ele < low) low = a.ele; });
    for (var j = 0, c = 0; j <= 320; j++) { var want = dist * j / 320, sum = 0, cnt = 0; while (c < p.length - 1 && p[c].d < want) c++; for (i = Math.max(0, c - 40); i <= Math.min(p.length - 1, c + 40); i++) if (Math.abs(p[i].d - want) <= dist / 640) { sum += p[i].ele; cnt++; } prof.push(Math.round(cnt ? sum / cnt : p[c].ele)); }
  }
  var minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity; p.forEach(function (a) { minx = Math.min(minx, a.x); maxx = Math.max(maxx, a.x); miny = Math.min(miny, a.y); maxy = Math.max(maxy, a.y); });
  var f = 10000 / Math.max(maxx - minx, maxy - miny, 1), X = function (a) { return Math.round((a.x - minx) * f); }, Y = function (a) { return Math.round((maxy - a.y) * f); };
  p.forEach(function (a) { a.x0 = X(a); a.y0 = Y(a); }); p.forEach(function (a) { a.x = a.x0; a.y = a.y0; });
  var night = runs.map(function (r) { return [p[r[0]], p[r[1]]]; }), hours = [];
  if (timed) for (var hr = 1, z = 0; hr * 3600 < secs; hr++) { while (z < p.length - 1 && p[z].t - p[0].t < hr * 3600) z++; hours.push([hr, p[z].x, p[z].y, Math.round(p[z].d / dist * 1e4)]); }
  var line = thin(p, 1500), flat = []; line.forEach(function (a) { flat.push(a.x, a.y); });
  var day = timed ? new Date((p[0].t + p[0].lon / 15 * 3600) * 1000) : null;
  return { v: 1, r: flat, n: night.map(function (x) { return [line.indexOf(x[0]), line.indexOf(x[1]), Math.round(x[0].d / dist * 1e4), Math.round(x[1].d / dist * 1e4)]; }), h: hours, p: prof, u: units === "km" ? "km" : "mi", s: "night", raw: { m: Math.round(dist), up: Math.round(gain) },
    t: { title: (raw.name || "").slice(0, 40), place: "", date: day ? MONTHS[day.getUTCMonth()] + " " + day.getUTCDate() + ", " + day.getUTCFullYear() : "", dist: lengthText(dist, units), time: timed ? clock(secs) : "", climb: hasEle ? climbText(gain, units) : "", dark: dark ? clock(dark) : "", line: "" } };
}

/* ---------- drawing: a list of outlines { d: [cmd, x, y, ...], f: fill, s: line colour, w: line width } ---------- */
var STYLES = {
  night: { name: "Night", bg: "#0f1411", ink: "#f4f1e8", soft: "#9ba59c", day: "#a9d63a", dark: "#5b86dc", band: "#1b2430", rule: "#2b352e" },
  paper: { name: "Paper", bg: "#f6f1e6", ink: "#1b1d1a", soft: "#6b685e", day: "#d1512a", dark: "#27406b", band: "#dfe0dd", rule: "#d5cdbb" },
  forest: { name: "Forest", bg: "#1d3529", ink: "#f5eedc", soft: "#a9b8a6", day: "#f0b545", dark: "#8fb6e6", band: "#294a45", rule: "#355243" }
};
var cache = {};
function glyph(w, ch) {
  var id = w + ch; if (cache[id]) return cache[id]; var F = g.MSPrintFont[w], q = F[ch] || F[" "], cmds = [], re = /([MLQCZ])([^MLQCZ]*)/g, m;
  while ((m = re.exec(q[1]))) cmds.push([m[1], m[2] ? m[2].trim().split(" ").map(Number) : []]);
  return (cache[id] = { a: q[0], c: cmds });
}
function clean(s) { return String(s == null ? "" : s).normalize("NFC").replace(/[\u2010-\u2012\u2212]/g, "-").replace(/\s+/g, " ").trim(); }
function missing(s) { var F = g.MSPrintFont.b, out = []; Array.from(clean(s)).forEach(function (c) { if (!F[c] && out.indexOf(c) < 0) out.push(c); }); return out; }
function wide(s, w, size, track) { var t = 0, l = Array.from(s); l.forEach(function (c) { t += glyph(w, c).a / 1000 * size + (track || 0); }); return l.length ? t - (track || 0) : 0; }
function text(list, s, x, y, o) { // o: w weight, size, fill, track, align
  s = clean(s); if (!s) return; var k = o.size / 1000, d = [], len = wide(s, o.w, o.size, o.track); if (o.align === "mid") x -= len / 2; if (o.align === "end") x -= len;
  Array.from(s).forEach(function (c) { var q = glyph(o.w, c), px = 0, py = 0; q.c.forEach(function (z) { var a = z[1], n = []; for (var i = 0; i < a.length; i += 2) n.push(x + a[i] * k, y - a[i + 1] * k);
    if (z[0] === "Q") n = [px + (n[0] - px) * 2 / 3, py + (n[1] - py) * 2 / 3, n[2] + (n[0] - n[2]) * 2 / 3, n[3] + (n[1] - n[3]) * 2 / 3, n[2], n[3]];
    d.push(z[0] === "Q" ? "C" : z[0]); for (i = 0; i < n.length; i++) d.push(n[i]); if (n.length) { px = n[n.length - 2]; py = n[n.length - 1]; } }); x += q.a * k + (o.track || 0); });
  list.push({ d: d, f: o.fill });
}
function box(x, y, w, h) { return ["M", x, y, "L", x + w, y, "L", x + w, y + h, "L", x, y + h, "Z"]; }
function dot(x, y, r) { var c = r * 0.5523; return ["M", x + r, y, "C", x + r, y + c, x + c, y + r, x, y + r, "C", x - c, y + r, x - r, y + c, x - r, y, "C", x - r, y - c, x - c, y - r, x, y - r, "C", x + c, y - r, x + r, y - c, x + r, y, "Z"]; }
function lines(s, size, track, max) { // one line, or two of about the same length
  if (wide(s, "b", size, track) <= max) return [s]; var w = s.split(" "), best = null;
  for (var i = 1; i < w.length; i++) { var a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), m = Math.max(wide(a, "b", size, track), wide(b, "b", size, track)); if (!best || m < best.m) best = { m: m, l: [a, b] }; }
  return best && best.m <= max ? best.l : null;
}
/* The route as day lines and night lines. Laps and out-and-backs run the same ground by day and by night: there the two colors take turns, or the lap drawn last would hide the others.
   The turns go by the place, not by the lap, so every lap has the same color at the same spot. */
function colors(xs, ys, nights) {
  var NEAR = 10, WIDE = 24, STEP = 4, BACK = 60, SHORT = 40, TURN = 52, BLUE = 18; // points on the paper; round line ends make a blue dash 8 longer
  var pts = [], cells = {}, out = { day: [], night: [], both: false }, s = 0, i, j;
  function around(x, y, r, fn) { var a = Math.floor(x / WIDE), b = Math.floor(y / WIDE); for (var u = a - 1; u <= a + 1; u++) for (var v = b - 1; v <= b + 1; v++) (cells[u + "," + v] || []).forEach(function (q) { var e = Math.sqrt((q.x - x) * (q.x - x) + (q.y - y) * (q.y - y)); if (e <= r) fn(q, e); }); }
  for (i = 1; i < xs.length; i++) { // short steps along the route; the last one of each stretch is the point of the route itself
    var dx = xs[i] - xs[i - 1], dy = ys[i] - ys[i - 1], len = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.ceil(len / STEP)), dark = nights.some(function (q) { return q[0] < i && i <= q[1]; });
    for (j = 1; j <= n; j++) pts.push({ x: xs[i - 1] + dx * j / n, y: ys[i - 1] + dy * j / n, s: s + len * (j - 0.5) / n, len: len / n, dark: dark, corner: j === n });
    s += len;
  }
  if (nights.length) {
    pts.forEach(function (p) { // the spot a step belongs to: one from an earlier pass, or a new one
      var best = null, far = NEAR, side = null, off = WIDE;
      around(p.x, p.y, WIDE, function (q, e) { if (p.s - q.s < BACK) return; if (e <= NEAR) { if (p.dark) q.night = true; else q.day = true; } if (e <= far) { far = e; best = q; } if (e <= off) { off = e; side = q; } });
      if (!best) { best = { x: p.x, y: p.y, s: p.s, turn: side ? side.turn : p.s, day: !p.dark, night: p.dark }; var id = Math.floor(p.x / WIDE) + "," + Math.floor(p.y / WIDE); (cells[id] = cells[id] || []).push(best); }
      p.spot = best;
    });
    for (i = 0; i < pts.length; i = j) { // where the route only crosses itself, nothing takes turns
      var sum = 0, shared = pts[i].spot.day && pts[i].spot.night; for (j = i; j < pts.length && (pts[j].spot.day && pts[j].spot.night) === shared; j++) sum += pts[j].len;
      if (shared && sum >= SHORT) { out.both = true; for (var k = i; k < j; k++) pts[k].dark = pts[k].spot.turn % TURN < BLUE; }
    }
  }
  var d = ["M", xs[0], ys[0]]; pts.forEach(function (p, n) { var next = pts[n + 1], ends = !next || next.dark !== p.dark; if (p.corner || ends) d.push("L", p.x, p.y); if (ends) { out[p.dark ? "night" : "day"].push(d); d = ["M", p.x, p.y]; } });
  return out;
}
var kept = {};
function draw(o, mark) {
  var c = STYLES[o.s] || STYLES.night, L = [], M = 92, iw = W - 2 * M, t = o.t, i;
  L.push({ d: box(0, 0, W, H), f: c.bg });
  // title: as big as fits, on one line or two
  var title = clean(t.title).toUpperCase() || "YOUR RACE", size = 104, ls = null; while (!(ls = lines(title, size, size * 0.01, iw)) && size > 20) size -= 4; ls = ls || [title];
  var y = 96 + size * 0.7; ls.forEach(function (s, n) { if (n) y += size * 1.0; text(L, s, M, y, { w: "b", size: size, fill: c.ink, track: size * 0.01 }); });
  var sub = [clean(t.place), clean(t.date)].filter(Boolean).join("  \u2022  "), ss = 30; while (wide(sub, "r", ss, 0.6) > iw && ss > 12) ss--; if (sub) { y += 54; text(L, sub, M, y, { w: "r", size: ss, fill: c.soft, track: 0.6 }); }
  // the route
  var top = y + 62, prof = o.p.length > 10, bottom = prof ? 1236 : 1420, r = o.r, xs = [], ys = []; for (i = 0; i < r.length; i += 2) { xs.push(r[i]); ys.push(r[i + 1]); }
  var bw = Math.max.apply(null, xs) || 1, bh = Math.max.apply(null, ys) || 1, pad = 26, k = Math.min((iw - 2 * pad) / bw, (bottom - top - 2 * pad) / bh), ox = (W - bw * k) / 2, oy = top + (bottom - top - bh * k) / 2, X = function (v) { return ox + v * k; }, Y = function (v) { return oy + v * k; };
  function path(a, b) { var d = []; for (var j = a; j <= b; j++) d.push(j === a ? "M" : "L", X(xs[j]), Y(ys[j])); return d; }
  L.push({ d: path(0, xs.length - 1), s: c.bg, w: 15 }); var id = [k, ox, oy].join(), way = kept.r === r && kept.id === id ? kept.way : colors(xs.map(X), ys.map(Y), o.n); kept = { r: r, id: id, way: way }; // the page draws again at every letter typed
  [["day", c.day], ["night", c.dark]].forEach(function (q) { way[q[0]].forEach(function (d) { L.push({ d: d, s: q[1], w: 8 }); }); });
  // a dot for every hour, a number where there is room
  var hs = o.h, step = hs.length <= 12 ? 1 : hs.length <= 40 ? 2 : 6, taken = [], end = xs.length - 1;
  hs.forEach(function (h) { L.push({ d: dot(X(h[1]), Y(h[2]), 6.5), f: c.ink, s: c.bg, w: 3 }); taken.push([X(h[1]) - 8, Y(h[2]) - 8, 16, 16]); });
  L.push({ d: dot(X(xs[0]), Y(ys[0]), 12), f: c.bg, s: c.ink, w: 5 }); taken.push([X(xs[0]) - 15, Y(ys[0]) - 15, 30, 30]);
  if (Math.abs(X(xs[0]) - X(xs[end])) + Math.abs(Y(ys[0]) - Y(ys[end])) > 24) { L.push({ d: dot(X(xs[end]), Y(ys[end]), 12), f: c.ink, s: c.bg, w: 4 }); taken.push([X(xs[end]) - 15, Y(ys[end]) - 15, 30, 30]); }
  var road = []; for (i = 1; i <= end; i++) { var x1 = X(xs[i - 1]), y1 = Y(ys[i - 1]), x2 = X(xs[i]), y2 = Y(ys[i]), n = Math.max(1, Math.ceil((Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 8)); for (var u = 0; u < n; u++) road.push([x1 + (x2 - x1) * u / n, y1 + (y2 - y1) * u / n]); }
  hs.forEach(function (h) { if (h[0] % step) return; var s = String(h[0]), w = wide(s, "b", 19), x0 = X(h[1]), y0 = Y(h[2]), best = null;
    [[1, 0], [-1, 0], [0, -1], [0, 1], [0.75, -0.8], [-0.75, -0.8], [0.75, 0.8], [-0.75, 0.8]].forEach(function (v) { [14, 24].forEach(function (far) { var b = [x0 + v[0] * (far + w / 2) - w / 2 - 2, y0 + v[1] * (far + 7) - 9, w + 4, 18], bad = far / 10;
      if (b[0] < 20 || b[0] + b[2] > W - 20 || b[1] < top - 20 || b[1] + b[3] > bottom + 20) return; if (taken.some(function (q) { return b[0] < q[0] + q[2] && q[0] < b[0] + b[2] && b[1] < q[1] + q[3] && q[1] < b[1] + b[3]; })) return;
      road.forEach(function (q) { if (q[0] > b[0] - 4 && q[0] < b[0] + b[2] + 4 && q[1] > b[1] - 4 && q[1] < b[1] + b[3] + 4) bad += 1; }); if (!best || bad < best.bad) best = { bad: bad, b: b }; }); });
    if (best && best.bad < 6) { taken.push(best.b); text(L, s, best.b[0] + 2, best.b[1] + 16, { w: "b", size: 19, fill: c.ink }); } });
  // the climbs under it, with the dark hours shaded
  if (prof) {
    var py = 1276, ph = 150, lo = Math.min.apply(null, o.p), hi = Math.max.apply(null, o.p), span = Math.max(hi - lo, 60), P = function (v) { return py + ph - 8 - (v - lo) / span * (ph - 22); }, d = ["M", M, py + ph]; // a flat course must not look like the Alps
    o.n.forEach(function (n) { if (n[3] > n[2]) L.push({ d: box(M + iw * n[2] / 1e4, py, iw * (n[3] - n[2]) / 1e4, ph), f: c.band }); });
    o.p.forEach(function (v, j) { d.push("L", M + iw * j / (o.p.length - 1), P(v)); }); d.push("L", M + iw, py + ph, "Z"); var up = ["M", M, P(o.p[0])]; o.p.forEach(function (v, j) { if (j) up.push("L", M + iw * j / (o.p.length - 1), P(v)); });
    L.push({ d: d, f: c.rule }, { d: up, s: c.ink, w: 2.6 }, { d: ["M", M, py + ph, "L", M + iw, py + ph], s: c.soft, w: 1.4 });
    hs.forEach(function (h) { var x = M + iw * h[3] / 1e4; L.push({ d: ["M", x, py + ph, "L", x, py + ph + (h[0] % step ? 6 : 10)], s: c.soft, w: 1.4 }); });
    var free = -99; hs.forEach(function (h) { if (h[0] % step) return; var x = M + iw * h[3] / 1e4, w = wide(String(h[0]), "r", 15); if (x - w / 2 > free + 7 && x + w / 2 < W - M + 4) { text(L, String(h[0]), x, py + ph + 27, { w: "r", size: 15, fill: c.soft, align: "mid" }); free = x + w / 2; } });
  }
  // key
  var ky = prof ? 1486 : 1478, kx = M; if (hs.length) { L.push({ d: dot(kx + 7, ky - 5, 6), f: c.ink }); text(L, "every hour", kx + 22, ky, { w: "r", size: 17, fill: c.soft }); kx += 142; }
  if (o.n.length) [["day", c.day], ["night", c.dark]].concat(way.both ? [["both", c.day]] : []).forEach(function (q) { L.push({ d: ["M", kx, ky - 5, "L", kx + 34, ky - 5], s: q[1], w: 6 }); if (q[0] === "both") L.push({ d: ["M", kx + 12, ky - 5, "L", kx + 22, ky - 5], s: c.dark, w: 6 }); text(L, q[0], kx + 44, ky, { w: "r", size: 17, fill: c.soft }); kx += 104; });
  // the numbers
  var st = [["Distance", t.dist], ["Time", t.time], ["Climb", t.climb], ["In the dark", o.n.length ? t.dark : ""]].filter(function (q) { return clean(q[1]); }), cw = st.length ? iw / st.length : 0, sy = 1588;
  L.push({ d: ["M", M, 1512, "L", W - M, 1512], s: c.rule, w: 2 }); var big = 46; st.forEach(function (q) { while (wide(clean(q[1]), "b", big) > cw - 20 && big > 12) big--; });
  st.forEach(function (q, n) { text(L, q[1], M + cw * n, sy, { w: "b", size: big, fill: c.ink }); text(L, q[0], M + cw * n, sy - 46, { w: "r", size: 18, fill: c.soft }); });
  var note = clean(t.line), ns = 24; while (wide(note, "r", ns) > iw && ns > 10) ns--; if (note) text(L, note, M, 1648, { w: "r", size: ns, fill: c.ink });
  if (mark) text(L, mark, W - M, 1694, { w: "r", size: 24, fill: c.soft, align: "end" });
  return L;
}
function paint(ctx, list, scale) {
  ctx.save(); ctx.scale(scale, scale); ctx.lineJoin = ctx.lineCap = "round";
  list.forEach(function (q) { var d = q.d, i = 0; ctx.beginPath(); while (i < d.length) switch (d[i]) { case "M": ctx.moveTo(d[i + 1], d[i + 2]); i += 3; break; case "L": ctx.lineTo(d[i + 1], d[i + 2]); i += 3; break; case "C": ctx.bezierCurveTo(d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5], d[i + 6]); i += 7; break; default: ctx.closePath(); i++; }
    if (q.f) { ctx.fillStyle = q.f; ctx.fill(); } if (q.s) { ctx.strokeStyle = q.s; ctx.lineWidth = q.w; ctx.stroke(); } });
  ctx.restore();
}
/* The same list as a one-page PDF, 18 x 24 inches. Outlines only: no fonts, no pictures, sharp at any size. */
function pdf(list) {
  var out = ["1 j 1 J"], f = function (n) { return String(Math.round(n * 100) / 100); }, rgb = function (h) { return [1, 3, 5].map(function (i) { return f(Math.round(parseInt(h.substr(i, 2), 16) / 2.55) / 100); }).join(" "); };
  list.forEach(function (q) { var d = q.d, i = 0, l = []; if (q.f) l.push(rgb(q.f) + " rg"); if (q.s) l.push(rgb(q.s) + " RG " + f(q.w) + " w");
    while (i < d.length) { var n = d[i] === "C" ? 6 : d[i] === "Z" ? 0 : 2, a = d.slice(i + 1, i + 1 + n).map(function (v, j) { return f(j % 2 ? H - v : v); }); l.push(a.concat({ M: "m", L: "l", C: "c", Z: "h" }[d[i]]).join(" ")); i += n + 1; }
    l.push(q.f && q.s ? "B" : q.f ? "f" : "S"); out.push(l.join("\n")); });
  var s = out.join("\n"), objs = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 " + W + " " + H + "]/Resources<<>>/Contents 4 0 R>>", "<</Length " + s.length + ">>\nstream\n" + s + "\nendstream", "<</Title(Course print)/Creator(100milesupply.com)>>"], t = "%PDF-1.4\n", at = [];
  objs.forEach(function (o, i) { at.push(t.length); t += (i + 1) + " 0 obj\n" + o + "\nendobj\n"; }); var x = t.length;
  t += "xref\n0 6\n0000000000 65535 f \n" + at.map(function (n) { return ("000000000" + n).slice(-10) + " 00000 n \n"; }).join("") + "trailer\n<</Size 6/Root 1 0 R/Info 5 0 R>>\nstartxref\n" + x + "\n%%EOF\n";
  var b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b;
}
/* The course on the page before a file is picked. Made up: a loop with a long out-and-back, 27 hours. */
function sample() {
  var pts = [], n = 2600, t0 = Date.UTC(2026, 5, 20, 12) / 1000; // 6 AM in the Mountain time zone
  for (var i = 0; i <= n; i++) { var a = i / n, th = a * 2 * Math.PI, r = 0.16 + 0.05 * Math.sin(3 * th + 1) + 0.022 * Math.sin(7 * th) + 0.009 * Math.sin(17 * th + 2) + 0.004 * Math.sin(41 * th), spur = Math.max(0, 1 - Math.abs(a - 0.52) / 0.09) * 0.13;
    pts.push({ lat: 39.2 + (r + spur) * Math.cos(th) * 0.95, lon: -106.4 + (r + spur * 0.4) * Math.sin(th) * 1.35, ele: 2900 + 420 * Math.sin(5 * th - 1) + 210 * Math.sin(11 * th) + 60 * Math.sin(37 * th), t: t0 + 27.3 * 3600 * Math.pow(a, 1.12) }); }
  var d = design({ name: "Your race here", pts: pts }, "mi"); d.t.place = "Your town"; d.t.line = "Your own line: a name, a bib number, a thank you"; d.t.dist = "100 mi"; return d;
}
g.MSPrint = { W: W, H: H, STYLES: STYLES, read: read, readFit: readFit, open: open, join: join, design: design, draw: draw, paint: paint, pdf: pdf, sample: sample, sun: sun, missing: missing, lengthText: lengthText, climbText: climbText };
})(typeof window === "undefined" ? globalThis : window);
