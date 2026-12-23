// robots.txt as RFC 9309 reads it: the group with our name, else "*"; the longest matching rule wins, and a tie allows.
export function robots(text, agent) {
  const groups = []; let cur = null, fresh = false;
  for (const raw of String(text).split(/\r\n?|\n/)) {
    const m = raw.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2];
    if (k === "user-agent") { if (!fresh) groups.push(cur = { names: [], rules: [], delay: 0 }); cur.names.push(v.toLowerCase()); fresh = true; continue; }
    if (k === "sitemap") continue;
    fresh = false; if (!cur) continue;
    if ((k === "allow" || k === "disallow") && v) cur.rules.push({ allow: k === "allow", path: v });
    if (k === "crawl-delay" && Number(v) > 0) cur.delay = Math.max(cur.delay, Number(v));
  }
  const name = agent.toLowerCase(), mine = groups.filter((g) => g.names.includes(name)), use = mine.length ? mine : groups.filter((g) => g.names.includes("*"));
  const list = use.flatMap((g) => g.rules);
  // "*" and "$" without a regular expression: a pattern full of stars can't make this slow.
  const hits = (p, path) => {
    const end = p.endsWith("$"), parts = (end ? p.slice(0, -1) : p).split("*"), tail = parts.length > 1 ? parts.pop() : null;
    if (!path.startsWith(parts[0])) return false;
    let at = parts[0].length;
    if (tail === null) return !end || at === path.length;
    for (const x of parts.slice(1)) { const i = path.indexOf(x, at); if (i < 0) return false; at = i + x.length; }
    return end ? path.length - tail.length >= at && path.endsWith(tail) : path.indexOf(tail, at) >= 0;
  };
  return {
    delay: Math.max(0, ...use.map((g) => g.delay)),
    allowed(path) {
      let best = null;
      for (const r of list) if (hits(r.path, path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
      return !best || best.allow;
    },
  };
}
