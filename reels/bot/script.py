"""Small Reel scripts (reels/scripts/*.json): the strict checker, and the step that turns one into a full race.json.

  python3 reels/bot/script.py check            checks every script and course in the repo
  python3 reels/bot/script.py rows [names]     prints reel_scripts rows as SQL for the database (see README, "Small scripts")
Needs only Pillow. Format: reels/README.md
"""
import datetime, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPTS, COURSES, FONT = HERE.parent / "scripts", HERE.parent / "courses", HERE.parent / "kit3d/fonts/Archivo.ttf"
LENGTH = [20, 28]  # seconds, end card included
LINE_PX = 1080 - 192  # the kit shrinks a longer line until it fits this
FORMATS = {"race story", "weather", "cutoff clock", "who makes it", "pace math"}
GROUND = ["Real elevation data, hills drawn 1.2x taller. Course line and", "ground colors are approximate."]
END_CARD = {"type": "app", "say": "See how ready you are. Search One Hundred Mile Coach, on the App Store.",
            "lines": [["How ready", 124], ["are you?", 124, 1]], "search": "100 Mile Coach", "type_at": 1.5, "hold": 1.5}
# What a Reel may never promise or name. Matched on all its words: spoken, on screen, caption and first comment.
FORBIDDEN = [
    (r"\b(comment|reply|type|dm|message)\b[^.!?\n]{0,30}\bplan\b", 'asks people to comment "PLAN": nothing answers those comments'),
    (r"\b(miss|missed|skip|skipped|missing)\b[^.!?\n]{0,30}\b(run|runs|workout|day|long run)\b", "says something about a missed run: the app does not change the plan after one"),
    (r"\bplan\b[^.!?\n]{0,30}\b(adapts?|adjusts?|rebuilds?|reshuffles?|changes)\b", "says the plan changes by itself"),
    (r"\blink\b[^.!?\n]{0,12}\bbio\b", 'says "link in bio": captions name the app on the App Store instead'),
    (r"\bunlimited\b", "promises something unlimited: the chat has a daily limit"),
    (r"\b(guarantee[ds]?|risk[- ]free|100% free)\b", "makes a guarantee"),
    (r"[$€£]\s?\d", "names a price: prices change"),
    (r"\bwestern states\b", "names Western States, which needs permission"),
]
SMALL = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split())}
SMALL.update({w: 10 * i for i, w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split(), 2)})


def digits(text):
    """Spoken numbers as digits: 'nineteen eighty-one' -> '1981', 'a hundred and forty-seven' -> '147'."""
    out, total, cur, open_ = [], 0, 0, False
    toks = re.findall(r"[a-z]+|\d[\d,]*(?:[.:]\d+)*%?|[^\sa-z\d]", re.sub(r"(?<=[a-z])['’](?=[a-z])", "", text.lower()).replace("-", " "))

    def close():
        nonlocal total, cur, open_
        if open_:
            out.append(str(total + cur))
        total, cur, open_ = 0, 0, False

    for i, w in enumerate(toks):
        after = toks[i + 1] if i + 1 < len(toks) else ""
        if w in SMALL:
            v = SMALL[w]
            if not open_ or (cur == 0 and total) or (cur and cur % 100 == 0) or (v and v < 10 and cur % 10 == 0 and cur % 100 >= 20):
                cur += v
            elif 10 <= cur <= 99 and v >= 10:
                cur = cur * 100 + v  # years: nineteen eighty, twenty eleven
            else:
                close()
                cur = v
            open_ = True
        elif w == "hundred":
            cur, open_ = (cur or 1) * 100, True
        elif w == "thousand":
            total, cur, open_ = (cur or 1) * 1000, 0, True
        elif w == "and" and open_ and (cur or total) and (cur or 100) % 100 == 0 and after in SMALL:
            continue
        elif w == "a" and after in ("hundred", "thousand"):
            close()
        else:
            close()
            out.append(w)
    close()
    return " ".join(out)


def numbers(text):
    text = re.sub(r"100 mile coach|one hundred mile coach", "", text, flags=re.I)  # our own name
    return {n.replace(",", "").rstrip("%") for n in re.findall(r"\d[\d,]*(?:[.:]\d+)*%?", digits(text))} - {"1"}  # "one of them" is not a fact


def load(name):
    if not re.fullmatch(r"[a-z0-9-]{3,60}", str(name)):
        raise ValueError(f"script name {name!r}: small letters, digits and dashes only")
    f = SCRIPTS / f"{name}.json"
    if not f.exists():
        raise ValueError(f"no script called {name} in reels/scripts")
    return json.loads(f.read_text())


def course(slug):
    f = COURSES / f"{slug}.json"
    if not re.fullmatch(r"[a-z0-9-]{3,60}", str(slug)) or not f.exists():
        raise ValueError(f"no course called {slug} in reels/courses (there are: {', '.join(sorted(p.stem for p in COURSES.glob('*.json')))})")
    return json.loads(f.read_text())


def seconds(s):
    """Rough length from the letters (2 s off at most on the first 20 scripts). The real voice is measured before the render."""
    say = [x["say"] for x in s["scenes"]] + ([END_CARD["say"]] if s.get("end_card") else [])
    return 0.0585 * sum(map(len, say)) + 0.55 * len(say) + (0.2 if s.get("end_card") else 0.4)


def words_of(s):
    """(place, text) for every word people see or hear."""
    for i, x in enumerate(s.get("scenes", [])):
        yield f"scene {i} voice", str(x.get("say", ""))
        yield f"scene {i}", " ".join([str(ln[0]) for ln in x.get("lines", [])])
        for k in ("sub", "label", "start_label", "finish_label", "started", "finished"):
            yield f"scene {i} {k}", str(x.get(k, ""))
        for k in ("number", "hours", "nights", "start", "finish"):
            yield f"scene {i} {k}", str(x.get(k, ""))
        if "count" in x:
            yield f"scene {i} count", " ".join(map(str, [x["count"].get("to", ""), x["count"].get("unit", ""), *x["count"].get("mark", [])]))
    yield "fine print", str(s.get("fine_print", ""))
    for k in ("hook", "caption", "first_comment"):
        yield k, str((s.get("post") or {}).get(k, ""))


def two_sites(f):
    site = lambda u: (re.match(r"https://(?:www\.)?([\w.-]+\.[a-z]{2,})(?:/|$)", str(u)) or [None, None])[1]
    return bool(site(f.get("second"))) and site(f.get("second")) != site(f.get("source"))


def number_sources(s):
    """Every number people see or hear, where it is, and the page behind it. Saved with the finished video, so a person can check it line by line.
    source is None for a number that no fact has: problems_in refuses that script. A number out of the race's own name has the source "name"."""
    name, out = numbers(course(s["course"])["name"]), {}
    for place, t in words_of(s):
        for n in numbers(t):
            out.setdefault(n, []).append(place)
    rows = []
    for n, places in sorted(out.items(), key=lambda x: float(x[0]) if re.fullmatch(r"[\d.]+", x[0]) else 0):
        f = next((f for f in s["facts"] if n in numbers(f.get("claim", ""))), None)
        rows.append({"number": n, "where": places, "source": f["source"] if f else "name" if n in name else None, **({"second": f["second"]} if f and "second" in f else {})})
    return rows


def problems_in(s, today=None):
    """Every reason not to render this script, in plain words. Empty list = good."""
    from PIL import ImageFont

    today, bad = today or datetime.date.today(), []
    need = {"version", "course", "format", "use_by", "facts", "scenes", "end_card", "fine_print", "post"}
    if need - set(s):
        return [f"missing: {', '.join(sorted(need - set(s)))}"]
    if set(s) - need - {"style"}:
        bad.append(f"unknown: {', '.join(sorted(set(s) - need - {'style'}))}")
    if s["version"] != 1:
        bad.append("version must be 1")
    if s["format"] not in FORMATS:
        bad.append(f"format must be one of {', '.join(sorted(FORMATS))}")
    if not isinstance(s["end_card"], bool):
        bad.append("end_card must be true or false")
    try:
        if datetime.date.fromisoformat(s["use_by"]) < today:
            bad.append(f"use_by {s['use_by']} has passed: read the sources again, then move the date")
    except (TypeError, ValueError):
        bad.append("use_by must be a date like 2027-06-30")
    try:
        c = course(s["course"])
    except ValueError as e:
        return bad + [str(e)]

    # Facts: each has a page behind it, and every number people see or hear is in one of them.
    known = numbers(c["name"])
    if not s["facts"]:
        bad.append("needs at least one fact")
    for i, f in enumerate(s["facts"]):
        if not f.get("claim") or not re.fullmatch(r"https://[\w.-]+\.[a-z]{2,}(/\S*)?", f.get("source", "")):
            bad.append(f"fact {i}: needs a claim and an https source page")
        try:
            if datetime.date.fromisoformat(f.get("read", "")) > today:
                bad.append(f"fact {i}: read on a day in the future")
        except (TypeError, ValueError):
            bad.append(f"fact {i}: needs the date its source was read")
        # A weather number is easy to get wrong: the race's own story said 105 degrees, the weather station 107 (Wasatch 2022).
        if re.search(r"\b\d+ ?(degrees|°|F\b)", f.get("claim", "")) and not two_sites(f):
            bad.append(f"fact {i}: a temperature needs a second page from another site, in \"second\"")
        elif "second" in f and not two_sites(f):
            bad.append(f"fact {i}: second must be an https page from another site")
        known |= numbers(f.get("claim", ""))
    texts = list(words_of(s))
    for place, t in texts:
        for n in sorted(numbers(t) - known):
            bad.append(f"{place}: the number {n} is in none of the facts")
        for rule, why in FORBIDDEN:
            if re.search(rule, digits(t)) or re.search(rule, t, re.I):
                bad.append(f"{place}: {why}")
        if re.search(r"[\U0001F000-\U0001FFFF—–]", t):
            bad.append(f"{place}: no emoji or long dashes (the font lacks them, the voice stumbles)")

    # Words on screen
    font = ImageFont.truetype(str(FONT), 100)
    for i, x in enumerate(s["scenes"]):
        if x.get("type") == "app":
            bad.append(f"scene {i}: leave the app scene out, end_card adds it")
        if not 2 <= len(str(x.get("say", "")).split()) <= 24:
            bad.append(f"scene {i}: the voice needs 2 to 24 words")
        high = 0
        for ln in x.get("lines", []):
            size = ln[1] if len(ln) > 1 else 100
            font = ImageFont.truetype(str(FONT), 100)
            font.set_variation_by_axes([850, 84])
            fits = min(size, LINE_PX / (font.getlength(str(ln[0])) / 100))
            high += size * 1.04
            if fits < max(80, size * 0.7):
                bad.append(f"scene {i}: {ln[0]!r} would shrink from {size} to {fits:.0f}px. Shorten it")
        if high > 480:
            bad.append(f"scene {i}: the lines are {high:.0f}px high together, at most 480")
        if len(x.get("sub", "")) > 40:
            bad.append(f"scene {i}: the small line has over 40 letters")
    if len(s["fine_print"]) > 66 or "affiliated" not in s["fine_print"]:
        bad.append("fine_print: one line, up to 66 letters, that says we are not affiliated and names the source")
    secs = seconds(s)
    if not LENGTH[0] - 2 <= secs <= LENGTH[1] + 2:
        bad.append(f"about {secs:.0f} seconds long, must be {LENGTH[0]} to {LENGTH[1]}")

    p = s["post"]
    if set(p) != {"hook", "caption", "first_comment", "cta"}:
        bad.append("post needs exactly hook, caption, first_comment and cta")
    cap = p.get("caption", "")
    if not cap.startswith(p.get("hook", "?")):
        bad.append("the caption starts with the hook")
    if "not affiliated" not in cap:
        bad.append("the caption must say we are not affiliated with the race")
    if len(cap) > 2200 or cap.count("#") > 5:
        bad.append("caption: up to 2200 letters and 5 hashtags")
    if p.get("cta") not in ("app", "follow"):
        bad.append("cta must be app or follow")
    if not bad:
        import run3d
        bad = run3d.problems_in(expand(s))
    return bad


def expand(s):
    """The full race.json the kit renders."""
    scenes = [dict(x) for x in s["scenes"]]
    scenes[-1]["fine_print"] = [s["fine_print"], *GROUND]
    if s["end_card"]:
        scenes.append(dict(END_CARD))
    else:
        scenes[-1]["hold"] = max(1.4, scenes[-1].get("hold", 0))  # the music needs room to fade
    return {**course(s["course"]), "style": "3d", "length_s": LENGTH, "scenes": scenes}


def open_ending(full):
    """The race and the last question stay on screen while the app is named, instead of the full-screen phone."""
    *rest, end, app = full["scenes"]
    if app["type"] != "app":
        return full
    return {**full, "scenes": [*rest, end, {**app, "open": True, "lines": end["lines"], "type_at": 0.35}]}


def from_job(cfg):
    """A job may carry the script itself or only its name. Returns (script or None, full config, problems).
    With "ending": "open" next to the name, the film ends without the full-screen phone (see open_ending)."""
    if cfg.get("ending") not in (None, "open"):
        return None, cfg, ['ending must be "open" or left out']
    if "script" in cfg:
        s = load(cfg["script"])
    elif "course" in cfg:
        s = cfg
    else:
        return None, cfg, []
    bad = problems_in(s)
    if bad:
        return s, cfg, bad
    full = expand(s)
    return s, open_ending(full) if cfg.get("ending") else full, bad


def rows(names):
    """SQL for the database worker: puts scripts in the bank, or refreshes them. Never touches one that was already used."""
    print("insert into reel_scripts (name, format, course, use_by, post) values")
    lit = lambda v: "'" + str(v).replace("'", "''") + "'"
    out = []
    for n in names:
        s = load(n)
        p = s["post"]
        post = {**p, "experiment": {"story_format": s["format"], "style": "race_data", "cta": p["cta"], "race_slug": s["course"], "script": n, "hook": p["hook"],
                                    "test": "reel-autofeed: small scripts", "explore": False, "cta_plan_dm": False, "ultra_hook": True, "platforms": ["instagram"],
                                    "made_by": "reel autofeed", "closing": "app_card" if s["end_card"] else "no_app", **({"app_screen": "1.0.6"} if s["end_card"] else {})}}
        post.pop("cta")
        out.append(f"({lit(n)}, {lit(s['format'])}, {lit(s['course'])}, {lit(s['use_by'])}, {lit(json.dumps(post))})")
    print(",\n".join(out) + "\non conflict (name) do update set format=excluded.format, course=excluded.course, use_by=excluded.use_by, post=excluded.post where reel_scripts.used_at is null;")


if __name__ == "__main__":
    sys.path.insert(0, str(HERE))
    todo = sys.argv[2:] or sorted(p.stem for p in SCRIPTS.glob("*.json"))
    found = {n: problems_in(load(n)) for n in todo}
    if sys.argv[1:2] == ["rows"]:
        if any(found.values()):
            sys.exit("not printed, some scripts have problems: run check")
        rows(todo)
    else:
        for n, bad in found.items():
            print(f"{'NO ' if bad else 'ok '} {n} (about {seconds(load(n)):.0f} s)" + "".join(f"\n     {b}" for b in bad))
        sys.exit(any(found.values()))
