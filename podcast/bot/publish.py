# Puts a finished episode on the feed: adds it to podcast/, checks the whole feed, commits and pushes to main.
# Nothing is pushed unless length, loudness, file size, feed and episode number all pass, and it ends with an error unless the push landed.
# Starts from the newest main on every try, so a second run or a change that came in meanwhile cannot give a double episode or number.
# Resets the checkout it runs in. usage: python podcast/bot/publish.py episode.json workdir
import datetime, json, os, re, shutil, subprocess, sys, time, urllib.parse, uuid
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
import audio
from audio import Refused

LIST, DIR, TRIES = "podcast/episodes.json", "podcast/episodes", 5
ITUNES = "{http://www.itunes.com/dtds/podcast-1.0.dtd}"


def git(*args, check=True):
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    if check and r.returncode:
        raise RuntimeError(f"git {args[0]}: {' '.join(r.stderr.split())[-300:]}")
    return r


def node(*args):
    r = subprocess.run(["node", *args], capture_output=True, text=True)
    if r.returncode:
        raise Refused(f"{os.path.basename(args[0])} failed: {' '.join(r.stderr.split())[-300:]}")
    return r.stdout


def load():
    with open(LIST) as f:
        return json.load(f)


def items(xml):
    """The episodes of a feed: {number: item}. Refuses a feed that podcast apps cannot read."""
    try:
        root = ET.fromstring(xml.encode())
    except ET.ParseError as e:
        raise Refused(f"the feed is not valid XML: {e}")
    channel, out = root.find("channel"), {}
    if channel is None or not all(channel.findtext(t) for t in ("title", "link", "description", "language", f"{ITUNES}explicit")) or channel.find(f"{ITUNES}image") is None:
        raise Refused("the feed has no title, link, description, language, rating or cover")
    for item in channel.findall("item"):
        number = item.findtext(f"{ITUNES}episode") or ""
        if not number.isdigit() or int(number) in out:
            raise Refused(f"the feed has episode number '{number}' twice, or it is not a number")
        out[int(number)] = item
    guids = [i.findtext("guid") for i in out.values()]
    if not all(guids) or len(set(guids)) != len(guids):
        raise Refused("two episodes in the feed have the same guid, or one has none")
    return out


def check_list(eps):
    for key in ("n", "db_id", "file"):
        seen = [e[key] for e in eps if e.get(key) is not None]
        if len(set(seen)) != len(seen):
            raise Refused(f"two episodes have the same {key}")
    for e in eps:
        if type(e.get("n")) is not int or e["n"] < 1:
            raise Refused(f"'{e.get('n')}' is not an episode number")
        if not re.fullmatch(r"[\w-]+\.mp3", e["file"]) or not os.path.isfile(f"{DIR}/{e['file']}"):
            raise Refused(f"episode {e['n']} has no audio file {e['file']}")
        if os.path.getsize(f"{DIR}/{e['file']}") != e["bytes"]:
            raise Refused(f"episode {e['n']} is {os.path.getsize(DIR + '/' + e['file'])} bytes, episodes.json says {e['bytes']}")


def check_item(item, e, m):
    """The episode as podcast apps see it, against its measured audio m."""
    n, box = e["n"], item.find("enclosure")
    if not (item.findtext("title") or "").strip() or not (item.findtext("description") or "").strip():
        raise Refused(f"episode {n} has no title or description in the feed")
    url = urllib.parse.urlparse(box.get("url") if box is not None else "")
    name = urllib.parse.parse_qs(url.query).get("f", [os.path.basename(url.path)])[0]
    if url.scheme != "https" or name != e["file"] or box.get("type") != "audio/mpeg":
        raise Refused(f"episode {n} does not point to {e['file']} in the feed")
    if box.get("length") != str(m["bytes"]):
        raise Refused(f"episode {n} is {m['bytes']} bytes, the feed says {box.get('length')}")
    said = item.findtext(f"{ITUNES}duration") or ""
    if not said.isdigit() or abs(int(said) - m["seconds"]) > 2:
        raise Refused(f"episode {n} is {m['seconds']:.0f} s long, the feed says '{said}'")
    try:
        when = parsedate_to_datetime(item.findtext("pubDate"))
    except (TypeError, ValueError):
        raise Refused(f"episode {n} has no readable date")
    if when > datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=5):
        raise Refused(f"episode {n} is dated in the future")


def add(ep, mp3):
    """Writes the episode into podcast/. Returns its number and the measured audio."""
    eps = load()
    old = next((e for e in eps if ep.get("replaces_n") is not None and e["n"] == ep["replaces_n"]), None)
    n = old["n"] if old else max([e["n"] for e in eps] or [0]) + 1
    file = f"{n:03d}-r{ep['id']}.mp3" if old else f"{n:03d}.mp3"  # new file name on a remake so apps fetch the new audio
    if os.path.exists(f"{DIR}/{file}"):
        raise Refused(f"{file} is already there, so {n} is not a free episode number")
    if old and os.path.exists(f"{DIR}/{old['file']}"):
        os.remove(f"{DIR}/{old['file']}")
    shutil.copyfile(mp3, f"{DIR}/{file}")
    m = audio.measure(f"{DIR}/{file}")
    name = {"A": "Jess", "B": "Mike"}
    with open(f"{DIR}/{n:03d}.txt", "w") as f:
        f.write("\n".join(f"{name.get(l['s'], 'Jess')}: {l['t']}" for l in ep["lines"]) + "\n")
    entry = {
        "n": n, "title": ep["title"], "summary": ep["summary"], "file": file, "transcript": f"{n:03d}.txt",
        "pub": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "duration_s": round(m["seconds"]), "bytes": m["bytes"],
        "race_slug": ep.get("race_slug"), "kind": ep.get("kind"), "db_id": ep["id"], "hosts": "Jess and Mike (AI voices)",
    }
    if old:  # remake of an existing episode: same number and publish date, new audio + script
        entry["pub"] = old["pub"]
        for k in ("newsletter_issue",):
            if k in old: entry[k] = old[k]
        eps[eps.index(old)] = entry
    else:
        eps.append(entry)
    with open(LIST, "w") as f:
        f.write(json.dumps(eps, indent=2) + "\n")
    return n, m


def check_all(ep, n, m, before, feed_before):
    """Everything that must be true of podcast/ now, given how it was before the episode was added."""
    eps = load()
    check_list(eps)
    entry = next(e for e in eps if e["n"] == n)
    if ep.get("replaces_n") is None and n != max([e["n"] for e in before] or [0]) + 1:
        raise Refused(f"{n} is not the next episode number")
    if [e for e in eps if e["n"] != n] != [e for e in before if e["n"] != n]:
        raise Refused("another episode changed in episodes.json")
    bad = audio.problem(m, sum(audio.count(l["t"]) for l in ep["lines"]))
    if bad:
        raise Refused(f"The audio of episode {n} is wrong: {bad}")
    was, now = items(feed_before), items(node("podcast/bot/feed.mjs"))
    if n not in now:
        raise Refused(f"episode {n} is not in the feed")
    check_item(now[n], entry, m)
    flat = lambda feed: {k: ET.tostring(v).strip() for k, v in feed.items() if k != n}
    if flat(was) != flat(now):
        raise Refused("the feed changed for another episode")


def clean():
    git("reset", "-q", "--hard")
    git("clean", "-fdq", "podcast")


def publish(ep_file, mp3):
    with open(ep_file) as f:
        ep = json.load(f)
    pushed, why = [], ""
    for i in range(TRIES):
        if i:
            print(f"Try {i} of {TRIES} did not reach GitHub: {why}", flush=True)
            time.sleep(float(os.environ.get("PODCAST_WAIT_S", 5)) * i)
        try:
            git("fetch", "-q", "origin", "main")
        except RuntimeError as e:
            why = e
            continue
        if any(git("merge-base", "--is-ancestor", sha, "FETCH_HEAD", check=False).returncode == 0 for sha in pushed):
            return print("The earlier push did arrive")
        git("reset", "-q", "--hard", "FETCH_HEAD")
        git("clean", "-fdq", "podcast")
        bad = node("podcast/bot/script.mjs", ep_file, LIST)
        if bad:
            raise Refused(f"Script #{ep.get('id')}: {bad}")
        before, feed_before = load(), node("podcast/bot/feed.mjs")
        n, m = add(ep, mp3)
        check_all(ep, n, m, before, feed_before)
        git("add", "-A", LIST, DIR)
        # Two runs with the same episode in the same second made the very same commit, so the one that lost found "its" push on main and
        # ended green, with a second build. The run line makes every commit its own.
        git("commit", "-q", "-m", f"Podcast: {ep['title']}", "-m", f"Run: {uuid.uuid4().hex}")
        pushed.append(git("rev-parse", "HEAD").stdout.strip())
        try:
            git("push", "-q", "origin", "HEAD:main")
            return print(f"episode {n}: {ep['title']}")
        except RuntimeError as e:
            why = e
    raise Refused(f"It could not be sent to GitHub in {TRIES} tries: {why}")


if __name__ == "__main__":
    if git("status", "--porcelain", "--untracked-files=no").stdout.strip():
        audio.stop("This checkout has unsaved changes, and publishing would erase them")
    try:
        publish(os.path.abspath(sys.argv[1]), os.path.abspath(f"{sys.argv[2]}/episode.mp3"))
    except Exception as e:  # whatever went wrong: leave no half-made episode behind, and end red
        clean()
        audio.stop(e if isinstance(e, Refused) else f"{type(e).__name__}: {e}")
