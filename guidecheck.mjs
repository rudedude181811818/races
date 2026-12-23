// Does a race guide answer what can cost a runner the place, the race or the money, and does it agree with itself?
// On Dec 23 2026, 25 guides were read against the races' own pages. Most errors came from our own writer: it was never asked about
// refunds, gear or bans, and it dropped the year of old charts. This file holds the check for both sides:
// build.mjs warns about published guides, and the guide writer (races-engine) runs the code between the two marks before it publishes.
// Between the marks: no imports and no outside names, so the writer can use the same text. Never edit the writer's copy by hand.
import { readFileSync } from "node:fs";

// <guide-rules>
// Every guide must have looked for these. An answer of null means "looked and did not find it", and that is fine. Not looking is not.
const GUIDE_RULES = {
  refund: { ask: "refunds, race credit, deferrals and passing the place on, each with its last day", re: /refund|race credit|deferr|deferral|transfer/i },
  gear: { ask: "gear the race requires, also gear that depends on the hour or the weather", re: /required gear|mandatory gear|must carry|requires? (?:you|runners) to carry/i },
  poles: { ask: "whether trekking poles are allowed", re: /\bpoles?\b/i },
  headphones: { ask: "whether headphones are allowed", re: /headphone|earbud|\bmusic\b/i },
  crew: { ask: "where crew may and may not help", re: /\bcrews?\b/i },
  pacers: { ask: "whether pacers are allowed, and from which mile", re: /\bpacers?\b/i },
  drop_bags: { ask: "which stations take drop bags, and when they must be handed in", re: /drop[- ]?bags?/i },
  forms: { ask: "forms, volunteer hours, proof, check-in or briefings that cost the place when missed", re: null },
};
function guideProblems(r, opts = {}) {
  const f = r.facts ?? {}, c = r.content ?? {}, out = [];
  const strings = (v) => typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
  const { sources, rules, years, ...shown } = f;
  const training = strings([c.training_focus, c.preview]), rest = strings([shown, c.intro, c.course_summary, c.key_challenges, c.race_day, c.faq]);
  const sentences = (a) => a.flatMap((s) => s.split(/(?<=[.!?;])\s+/));
  const said = sentences(rest);

  // 1. Not looked for. New guides carry facts.rules; older ones are judged by their text.
  for (const [k, q] of Object.entries(GUIDE_RULES)) {
    const a = rules?.[k];
    const looked = a && typeof a === "object" && "answer" in a && (a.answer === null || String(a.answer).trim()) && /^https?:\/\//.test(a.source_url ?? "");
    if (rules ? !looked : q.re && !(k === "gear" && (f.gear || f.mandatory_gear)) && !(typeof f[k] === "string" && f[k].trim()) && !said.some((s) => q.re.test(s))) out.push({ kind: "silent", text: `${k}: say ${q.ask}, or that we have not found it` });
  }

  // 2. Numbers from an earlier year's chart, shown as if they were for this edition.
  const edition = Number(String(r.edition_date ?? f.edition_date ?? "").slice(0, 4));
  const TOPIC = { start_time: /start/i, cutoffs: /cut-?offs?|aid stations?|aid miles/i };
  for (const [k, re] of Object.entries(TOPIC)) {
    let y = Number(years?.[k]) || 0;
    if (!years && k === "cutoffs" && (f.aid_stations ?? []).some((a) => a?.cutoff)) {
      const seen = (sources ?? []).filter((s) => re.test(s?.fields ?? "")).map((s) => (`${s.url} ${s.fields}`.replace(/\b(?:read|checked)\b[^,;.]*/gi, "").match(/20\d\d(?!\d)/g) ?? []).map(Number).filter((n) => n > 2015 && n <= edition));
      const all = seen.flat();
      if (all.length && Math.max(...all) < edition) y = Math.max(...all);
    }
    if (edition && y && y < edition && !said.some((s) => s.includes(String(y)) && (re.test(s) || /chart|schedule|handbook|guide/i.test(s)))) out.push({ kind: "year", text: `${k} is from ${y}, and the guide does not say so` });
  }

  // 3. "Not pulled" next to a list of times when runners are pulled.
  if (said.some((s) => /(?:instead of being|not) pulled/i.test(s)) && (f.aid_stations ?? []).some((a) => /pulled/i.test(a?.cutoff ?? ""))) out.push({ kind: "pulled", text: "the text says runners are not pulled, and the cutoff list says they are" });

  // 4. Training with poles for a race that bans them.
  const BAN = /\bno (?:\w+, )*(?:trekking |hiking )?poles\b|\bpoles?\b[^.]{0,30}\b(?:not (?:allowed|permitted)|banned|prohibited)|\b(?:bans?|not allow)\b[^.]{0,40}\bpoles\b/i;
  if (said.some((s) => BAN.test(s) && !/first|until|unless|without special/i.test(s)) && sentences(training).some((s) => /\bpoles?\b/i.test(s) && !/\bno\b|\bnot\b|\bn't\b|without|bans?\b/i.test(s))) out.push({ kind: "poles", text: "the race bans poles, and the training part tells people to use them" });

  // 5. Western States. opts.qualifies is our table of the official list; the writer does not have it, so there the lottery year must be named.
  const claims = said.filter((s) => /Western States/i.test(s) && /qualif|lottery/i.test(s) && !/\?$/.test(s.trim()));
  const no = /^(?:no|not)\b|\bnot (?:an?|on the|confirmed)\b|\bnon-qualifier|does not list|third-party/i, yes = claims.filter((s) => !no.test(s));
  if (yes.length && !claims.some((s) => no.test(s))) {
    if (typeof opts.qualifies === "boolean") { if (!opts.qualifies) out.push({ kind: "qualifier", text: "called a Western States qualifier, but it is not in our table of the official list" }); }
    else if (!yes.some((s) => /20\d\d/.test(s))) out.push({ kind: "qualifier", text: "says Western States qualifier without the year of the lottery it counts for" });
  }
  return out;
}
// </guide-rules>

export { GUIDE_RULES, guideProblems };
/** The text between the marks, for the writer's own copy. */
export const writerCopy = () => readFileSync(new URL(import.meta.url), "utf8").split("// <guide-rules>\n")[1].split("// </guide-rules>")[0];

/** One line for each guide that contradicts itself, and one line in all for what the older guides never answer. */
export function guideWarnings(races, qualifies) {
  const lines = [], silent = {};
  // These guides already tell the reader what is open or that the finish counts for a later lottery, so there is nothing left to fix.
  const told = /could not find it on the official list|not been able to confirm the 20\d\d race|can only count for a later lottery/;
  for (const r of races) for (const p of guideProblems(r, { qualifies: qualifies(r) })) {
    if (p.kind === "qualifier" && (r.content?.faq ?? []).some((q) => told.test(q?.a ?? ""))) continue;
    if (p.kind === "silent") { const k = p.text.split(":")[0]; silent[k] = (silent[k] || 0) + 1; } else lines.push(`${r.slug}: ${p.text}`);
  }
  const s = Object.entries(silent).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k.replace("_", " ")} ${n}`).join(", ");
  return s ? [...lines, `Guides that do not say, of ${races.length}: ${s}`] : lines;
}
