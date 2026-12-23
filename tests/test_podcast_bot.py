"""The podcast robot, from script to feed, with everything that can go wrong. Runs the real steps of .github/workflows/podcast-bot.yml in
order, with a made-up script list, a made-up voice (tests/podcast_stubs) and a GitHub that is a folder on this computer. No network.
The rule: when anything is wrong the run is red, main does not move and no site build is started.
Needs ffmpeg, node and: pip install numpy soundfile pyyaml"""
import glob, json, os, re, shutil, subprocess, sys, tempfile, unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import yaml

ROOT = Path(os.environ.get("PODCAST_ROOT") or Path(__file__).resolve().parent.parent)  # another checkout, to see what these tests say about it
HERE = Path(__file__).resolve().parent
FLOW = yaml.safe_load((ROOT / ".github/workflows/podcast-bot.yml").read_text())
SCRIPTS = "https://qgwbrwqyeyvrilwemtvy.supabase.co/rest/v1/podcast_episodes"
sys.path.insert(0, str(ROOT / "podcast/bot"))


def script(id=901, **change):
    lines = [{"s": "AB"[i % 2], "t": f"This is made-up line number {i} and " + "it has quite a few words " * 3 + "to say."} for i in range(26)]
    return {"id": id, "kind": "race", "title": f"Made-up race {id}: the course", "summary": "A made-up episode.", "lines": lines, "race_slug": f"made-up-{id}", "replaces_n": None, **change}


def sh(*cmd, cwd=None):
    return subprocess.run(cmd, cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


class Red(Exception):
    pass


class Robot(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.all = Path(tempfile.mkdtemp(prefix="podcast-"))
        cls.addClassCleanup(shutil.rmtree, cls.all, True)
        seed = cls.all / "seed"
        shutil.copytree(ROOT / "podcast", seed / "podcast", ignore=shutil.ignore_patterns("__pycache__"))
        for f in ("podcast.mjs", "appline.mjs", "readdb.mjs", ".gitignore"):
            shutil.copy(ROOT / f, seed / f)
        # The robot adds a real episode every week. The tests start from the first two, so the next number is always 3.
        kept = [e for e in json.loads((seed / "podcast/episodes.json").read_text()) if e["n"] <= 2]
        (seed / "podcast/episodes.json").write_text(json.dumps(kept, indent=2, ensure_ascii=False) + "\n")
        for f in (seed / "podcast/episodes").iterdir():
            if f.name not in {name for e in kept for name in (e["file"], e["transcript"])}:
                f.unlink()
        sh("git", "init", "-q", "-b", "main", cwd=seed)
        cls.save(seed, "start")
        sh("git", "clone", "-q", "--bare", str(seed), str(cls.all / "github"))
        cls.rendered = {}  # the same script at the same commit gives the same sound, so it is made once
        cls.bin = cls.all / "bin"
        cls.bin.mkdir()
        for name, body in {"sudo": "", "pip": "", "gh": 'echo "$@" >> "$GH_LOG"', "python": f'exec "{sys.executable}" "$@"'}.items():
            cls.tool(cls.bin, name, body)

    @staticmethod
    def tool(folder, name, body):
        (folder / name).write_text(f"#!/bin/bash\n{body}\n")
        (folder / name).chmod(0o755)

    @staticmethod
    def save(repo, message):
        sh("git", "add", "-A", cwd=repo)
        sh("git", "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "-m", message, cwd=repo)

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(dir=self.all))
        self.github = self.dir / "github"
        shutil.copytree(self.all / "github", self.github)
        self.log, self.env, self.before = "", {}, self.main()
        self.old = self.episodes()

    # ---------- GitHub on this computer ----------
    def main(self):
        return sh("git", "rev-parse", "main", cwd=self.github)

    def show(self, path):
        return subprocess.run(["git", "show", f"main:{path}"], cwd=self.github, check=True, capture_output=True).stdout

    def episodes(self):
        return json.loads(self.show("podcast/episodes.json"))

    def clone(self, sha=None):
        at = Path(tempfile.mkdtemp(dir=self.dir))
        sh("git", "clone", "-q", *([] if sha else ["--depth", "1"]), f"file://{self.github}", str(at))
        if sha:
            sh("git", "checkout", "-q", sha, cwd=at)
        return at

    def change_main(self, change, message="someone else's change"):
        at = self.clone()
        change(at)
        self.save(at, message)
        sh("git", "push", "-q", "origin", "HEAD:main", cwd=at)
        self.before, self.old = self.main(), self.episodes()

    def hook(self, body):
        self.tool(self.github / "hooks", "pre-receive", body)

    # ---------- the workflow ----------
    def job(self, name, art, trigger, matrix="", needs={}):
        """Runs the steps of one job like GitHub does. art = the folder with the run's artifacts. Returns the step outputs."""
        at, out = None, {}
        values = {"github.repository": "made/up", "secrets.GITHUB_TOKEN": "none", "matrix.shard": str(matrix), **{f"needs.check.outputs.{k}": v for k, v in needs.items()}}
        fill = lambda s: re.sub(r"\$\{\{ *(.+?) *\}\}", lambda m: values[m[1]], str(s))
        for step in FLOW["jobs"][name]["steps"]:
            use, given = step.get("uses", ""), {k: fill(v) for k, v in step.get("with", {}).items()}
            if step.get("if") and out.get("has_work") != "true":
                self.assertEqual(step["if"], "steps.next.outputs.has_work == 'true'")
                continue
            if "checkout" in use:
                at = self.clone(None if given.get("ref") == "main" else trigger)
            elif "upload-artifact" in use:
                found = glob.glob(str(at / given["path"]))
                if not found and given.get("if-no-files-found") == "error":
                    raise Red(f"{name}: no files for {given['name']}")
                (art / given["name"]).mkdir()
                for f in found:
                    shutil.copy(f, art / given["name"])
            elif "download-artifact" in use:
                to = at / given.get("path", ".")
                to.mkdir(exist_ok=True)
                for f in glob.glob(str(art / (given.get("name") or given["pattern"]) / "*")):
                    shutil.copy(f, to)
            elif "run" in step and step.get("name") != "Install":
                at = at or Path(tempfile.mkdtemp(dir=self.dir))
                result = at.parent / f"{at.name}.out"
                env = {
                    "PATH": f"{self.env.get('TOOLS', '')}:{self.bin}:{os.environ['PATH']}", "HOME": str(self.dir), "PYTHONPATH": str(HERE / "podcast_stubs"), "PYTHONDONTWRITEBYTECODE": "1",
                    "GITHUB_OUTPUT": str(result), "GH_LOG": str(self.dir / "gh"), "FAKE_LOG": str(self.dir / "net"), "DB_WAIT_MS": "1", "PODCAST_WAIT_S": "0.2",
                    **self.env, **{k: fill(v) for k, v in step.get("env", {}).items()},
                }
                run = fill(step["run"])
                if "next.mjs" in run:
                    run = run.replace("node ", f"node --import {(HERE / 'fakenet.mjs').as_uri()} ")
                r = subprocess.run(["bash", "-e", "-c", run], cwd=at, env=env, capture_output=True, text=True, timeout=300)
                self.log += r.stdout + r.stderr
                if r.returncode:
                    raise Red(f"{name}: {step.get('name')}")
                if result.exists():
                    out.update(line.split("=", 1) for line in result.read_text().splitlines())
        return out

    def make(self, rows, trigger=None, **voice):
        """The jobs before publish: find the script, render. Returns (artifacts or None when there is nothing to publish, red jobs)."""
        good = (json.dumps(rows), self.main())
        if not voice and not trigger and good in self.rendered:
            return self.rendered[good], []
        art, red = Path(tempfile.mkdtemp(dir=self.all)), []
        self.env |= {"FAKE_NET": json.dumps({SCRIPTS: [{"body": rows}]}), "VOICE": json.dumps(voice)}
        try:
            found = self.job("check", art, trigger or self.main())
            if found.get("refused"):
                try:
                    self.job("refused", art, trigger, needs=found)
                except Red as e:
                    red.append(str(e))
            if found["has_work"] != "true":
                return None, red
            for shard in FLOW["jobs"]["render"]["strategy"]["matrix"]["shard"]:
                self.job("render", art, trigger or self.main(), shard)
        except Red as e:
            return None, red + [str(e)]
        if not voice and not trigger and not red:
            self.rendered[good] = art
        return art, red

    def finish(self, art, trigger=None):
        try:
            self.job("publish", art, trigger or self.main())
            return []
        except Red as e:
            return [str(e)]

    def run_all(self, rows, tamper=None, **voice):
        art, red = self.make(rows, **voice)
        if art and tamper:
            art = shutil.copytree(art, self.dir / "tampered")
            tamper(art)
        return red + (self.finish(art) if art else [])

    def builds(self):
        return (self.dir / "gh").read_text().count("build.yml") if (self.dir / "gh").exists() else 0

    # ---------- what must be true afterwards ----------
    def refused(self, red, why):
        self.assertTrue(red, f"the run is green\n{self.log}")
        self.assertRegex(self.log, f"::error::.*{why}")
        self.assertNotIn("Traceback", self.log.split("::error::")[-1])
        self.assertEqual(self.main(), self.before, "main moved")
        self.assertEqual(self.builds(), 0, "a site build was started")

    def published(self, *numbers):
        """The old episodes are as they were, the new ones are there and match their files."""
        eps = self.episodes()
        self.assertEqual(eps[:len(self.old)], self.old)
        self.assertEqual([e["n"] for e in eps[len(self.old):]], list(numbers))
        for e in eps:
            self.assertEqual(len(self.show(f"podcast/episodes/{e['file']}")), e["bytes"])
        return eps[len(self.old):]

    # ---------- when all is well ----------
    def test_a_good_episode_goes_out_once(self):
        self.assertEqual(self.run_all([script()]), [], self.log)
        [e] = self.published(3)
        self.assertEqual((e["file"], e["db_id"], e["title"]), ("003.mp3", 901, "Made-up race 901: the course"))
        self.assertAlmostEqual(e["duration_s"] * 8000, e["bytes"], delta=16000)
        self.assertTrue(self.show("podcast/episodes/003.txt").startswith(b"Jess: This is made-up line number 0"))
        self.assertEqual(self.builds(), 1)
        self.assertEqual(self.run_all([script()]), [], "the next run finds nothing to do")
        self.published(3)
        self.assertEqual(self.builds(), 1)

    def test_a_remake_keeps_number_and_date(self):
        self.assertEqual(self.run_all([script(title=self.old[1]["title"], race_slug="western-states-100", replaces_n=2)]), [], self.log)
        one, two = self.episodes()
        self.assertEqual(one, self.old[0])
        self.assertEqual((two["n"], two["file"], two["pub"], two["db_id"]), (2, "002-r901.mp3", self.old[1]["pub"], 901))
        self.assertNotIn("002-r9.mp3", sh("git", "ls-tree", "--name-only", "-r", "main", cwd=self.github))

    def test_the_episodes_that_are_live_pass_every_check(self):
        import audio, publish
        os.chdir(ROOT)
        eps = publish.load()
        publish.check_list(eps)
        feed = publish.items(publish.node("podcast/bot/feed.mjs"))
        self.assertEqual(sorted(feed), sorted(e["n"] for e in eps))
        for e in eps:
            m = audio.measure(f"podcast/episodes/{e['file']}")
            self.assertIsNone(audio.problem(m, audio.count((ROOT / "podcast/episodes" / e["transcript"]).read_text())), e["title"])
            publish.check_item(feed[e["n"]], e, m)

    # ---------- the script ----------
    def test_empty_script(self):
        full = script()["lines"]
        for lines, why in (([], "has 0 lines"), (None, "has no lines"), (full[:19], "has 19 lines"), (full[:25] + [{"s": "A", "t": " ... "}], "line 26 has no words"), ([{"s": "A", "t": "Hi."}] * 30, "has 30 words")):
            with self.subTest(why):
                self.log = ""
                self.refused(self.run_all([script(lines=lines)]), f"#901 .*{why}")

    def test_an_empty_script_does_not_hold_up_the_next_one(self):
        self.assertEqual(self.run_all([script(901, lines=[]), script(902)]), ["refused: A script was refused"])
        self.assertEqual(self.published(3)[0]["db_id"], 902)

    # ---------- the voice ----------
    def test_voice_stops_halfway(self):
        self.refused_voice(self.run_all([script()], crash_line=13))

    def refused_voice(self, red):  # Python's own error, not ours
        self.assertEqual(red, ["render: Render shard"])
        self.assertIn("made-up crash", self.log)
        self.assertEqual((self.main(), self.builds()), (self.before, 0))

    def test_lines_are_missing(self):
        self.refused(self.run_all([script()], lambda art: shutil.rmtree(art / "lines-3")), "4 of 26 spoken lines are missing, the first is line 4")

    def test_silent_voice(self):
        self.refused(self.run_all([script()], silent=True), "Line 1 failed three times: only 0.0 s of voice")

    def test_a_silent_line_gets_another_try(self):
        self.assertEqual(self.run_all([script()], silent_first_try=True), [], self.log)
        self.published(3)

    def test_a_line_is_silent_cut_off_or_damaged(self):
        import soundfile
        def silent(f): soundfile.write(f, np.zeros(24000 * 9, "float32"), 24000)
        def cut(f): soundfile.write(f, soundfile.read(f)[0][:12000], 24000)
        def endless(f): soundfile.write(f, np.tile(soundfile.read(f)[0], 6), 24000)
        def half(f): os.truncate(f, 20)
        def nan(f): soundfile.write(f, np.full(24000 * 9, np.nan, "float32"), 24000, subtype="FLOAT")
        art, _ = self.make([script()])
        for spoil, why in ((silent, "Line 8: only 0.0 s"), (cut, "Line 8: only 0.5 s"), (endless, r"Line 8: \d+ s for 27 words"), (half, "Line 8 cannot be read"), (nan, "Line 8: there is no usable sound")):
            with self.subTest(spoil.__name__):
                bad = self.dir / spoil.__name__
                shutil.copytree(art, bad)
                spoil(str(bad / "lines-1/line_0007.wav"))
                self.log = ""
                self.refused(self.finish(bad), why)

    def test_very_short_audio(self):
        self.refused(self.run_all([script()], word_s=0.2), r"The finished audio is wrong: it is 1\d\d s long, 180 to 1800 is allowed")

    def test_finished_audio_is_quiet_short_damaged_or_the_wrong_size(self):
        """publish.py measures again by itself, so a mistake in the step before it cannot put bad sound on the feed."""
        good = ROOT / "podcast/episodes/001-r10.mp3"
        def ff(*how): return lambda to: sh("ffmpeg", "-v", "error", "-i", str(good), *how, str(to))
        cases = {
            "it measures -3.* LUFS": ff("-af", "volume=-20dB", "-b:a", "64k"), "it measures -(70.0|inf) LUFS|nan LUFS": ff("-af", "volume=0", "-b:a", "64k"), "it is 20 s long": ff("-t", "20", "-c", "copy"),
            "there is a silence of": ff("-af", "volume=0:enable='between(t,100,130)'", "-b:a", "64k"), "bytes, about": ff("-b:a", "128k"), "missing or empty": lambda to: to.touch(),
            "cannot read the audio": lambda to: to.write_bytes(b"<html>not audio</html>" * 900), "the file says 462 s and holds": lambda to: to.write_bytes(self.with_header(good)[:2_000_000]),
            "words in 462 s is": ff("-b:a", "64k"),
        }
        for i, (why, make) in enumerate(cases.items()):
            with self.subTest(why):
                self.log, at = "", self.clone()
                (at / "work").mkdir()
                make(at / "work/episode.mp3")
                self.refused(self.publish_only(at, script()), why)

    def with_header(self, mp3):
        to = self.dir / "header.mp3"
        sh("ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-c", "copy", "-write_xing", "1", str(to))
        return to.read_bytes()

    def publish_only(self, at, ep):
        (at / "episode.json").write_text(json.dumps(ep))
        r = subprocess.run([sys.executable, "podcast/bot/publish.py", "episode.json", "work"], cwd=at, capture_output=True, text=True, env={**os.environ, "HOME": str(self.dir), "PODCAST_WAIT_S": "0"})
        self.log += r.stdout + r.stderr
        self.assertEqual(sh("git", "status", "--porcelain", "--untracked-files=no", cwd=at), "", "a half-made episode was left behind")
        return ["publish"] if r.returncode else []

    # ---------- the feed ----------
    def test_wrong_feed(self):
        art, _ = self.make([script()])
        wrong = {
            'length="${e.bytes}"': ('length="${e.n > 2 ? e.bytes + 1 : e.bytes}"', r"episode 3 is \d+ bytes, the feed says \d+"),
            "<itunes:duration>${e.duration_s}": ("<itunes:duration>${e.n > 2 ? 60 : e.duration_s}", "episode 3 is .* s long, the feed says '60'"),
            "<itunes:episode>${e.n}": ("<itunes:episode>${Math.min(e.n, 2)}", "episode number '2' twice"),
            "100ms-longrun-ep-${e.n}": ("100ms-longrun-ep-${Math.min(e.n, 2)}", "same guid"),
            "${rfc822(e.pub)}": ("${e.n > 2 ? 'soon' : rfc822(e.pub)}", "episode 3 has no readable date"),
            "encodeURIComponent(e.file)": ("encodeURIComponent('001-r10.mp3')", "episode 3 does not point to 003.mp3"),
            "<title>${esc(e.title)}": ("<title>${esc(eps.length > 2 ? e.title + '!' : e.title)}", "the feed changed for another episode"),
            "<title>${esc(e.title)}</title>": ("<title>${e.n > 2 ? 'A & B' : esc(e.title)}</title>", "not valid XML"),
        }
        start = self.dir / "start"
        shutil.copytree(self.github, start)
        for old, (new, why) in wrong.items():
            with self.subTest(why):
                shutil.rmtree(self.github)
                shutil.copytree(start, self.github)
                def spoil(at):
                    code = (at / "podcast.mjs").read_text()
                    self.assertIn(old, code)
                    (at / "podcast.mjs").write_text(code.replace(old, new))
                self.change_main(spoil)
                self.log = ""
                self.refused(self.finish(art), why)

    def test_a_title_that_breaks_the_feed(self):
        self.refused(self.run_all([script(title="Bad \u0001 title")]), "not valid XML")

    def test_the_list_of_episodes_is_already_wrong(self):
        art, _ = self.make([script()])
        def twice(eps): eps.append({**eps[0], "db_id": 5, "file": "002.mp3"})
        def size(eps): eps[0]["bytes"] += 1
        def gone(eps): eps[0]["file"] = "001.mp3"
        start = self.dir / "start"
        shutil.copytree(self.github, start)
        for spoil, why in ((twice, "same n|episode number '1' twice"), (size, "episodes.json says"), (gone, "episode 1 has no audio file")):
            with self.subTest(why):
                shutil.rmtree(self.github)
                shutil.copytree(start, self.github)
                def change(at):
                    f = at / "podcast/episodes.json"
                    eps = json.loads(f.read_text())
                    spoil(eps)
                    f.write_text(json.dumps(eps))
                self.change_main(change)
                self.log = ""
                self.refused(self.finish(art), why)

    def test_the_next_number_is_taken(self):
        self.change_main(lambda at: (at / "podcast/episodes/003.mp3").write_bytes(b"left over"))
        self.refused(self.run_all([script()]), "003.mp3 is already there")

    # ---------- the same episode twice ----------
    def test_same_episode_twice(self):
        for ep, why in ((script(title="western states 100 - getting in, the course, and the cutoffs"), None), (script(title=self.old[1]["title"].upper() + "!"), "episode 2 .* is already about this"),
                        (script(race_slug="western-states-100"), "episode 2 .* is already about this"), (script(replaces_n=7), "replaces episode 7, which does not exist")):
            with self.subTest(why):
                self.log = ""
                self.refused(self.run_all([ep]), why or "episode 2 .* is already about this")

    def test_a_race_of_a_weekly_episode_may_get_its_own(self):
        self.assertEqual(self.run_all([script(race_slug="quad-rock-50")]), [], self.log)
        self.published(3)

    def test_a_publish_that_is_run_again(self):
        art, _ = self.make([script()])
        self.assertEqual(self.finish(art), [], self.log)
        self.before = self.main()
        (self.dir / "gh").unlink()
        self.refused(self.finish(art), "already published")
        self.published(3)

    # ---------- the upload ----------
    def test_upload_fails(self):
        self.hook("echo no room; exit 1")
        self.refused(self.run_all([script()]), "could not be sent to GitHub in 5 tries")

    def test_github_is_gone(self):
        art, _ = self.make([script()])
        self.tool(self.fake_git(), "git", f'[ "$1" = fetch ] && {{ echo "no route" >&2; exit 128; }}; exec {shutil.which("git")} "$@"')
        self.refused(self.finish(art), "could not be sent to GitHub in 5 tries: git fetch: no route")

    def fake_git(self):
        tools = self.dir / "tools"
        tools.mkdir()
        self.env["TOOLS"] = str(tools)
        return tools

    def test_upload_works_the_second_time(self):
        self.hook(f'[ -e "{self.dir}/tried" ] && exit 0; touch "{self.dir}/tried"; exit 1')
        self.assertEqual(self.run_all([script()]), [], self.log)
        self.published(3)

    def test_upload_arrived_but_the_answer_was_lost(self):
        art, _ = self.make([script()])
        self.tool(self.fake_git(), "git", f'{shutil.which("git")} "$@" || exit; if [ "$1" = push ] && [ ! -e "{self.dir}/lost" ]; then touch "{self.dir}/lost"; echo "connection reset" >&2; exit 1; fi')
        self.assertEqual(self.finish(art), [], self.log)
        self.assertIn("The earlier push did arrive", self.log)
        self.published(3)

    # ---------- two runs at once ----------
    def both(self, *arts):
        with ThreadPoolExecutor(2) as pool:
            return list(pool.map(self.finish, arts))

    def test_two_runs_with_the_same_episode(self):
        art, _ = self.make([script()])
        red = self.both(art, art)
        self.assertEqual(sorted(map(len, red)), [0, 1], self.log)
        self.assertRegex(self.log, "::error::.*already published")
        self.published(3)
        self.assertEqual(self.builds(), 1)

    def test_two_runs_with_the_same_episode_in_the_same_second(self):
        """The clock stands still, so everything in the two commits is equal. The run that loses must still see that it lost."""
        self.env |= {"GIT_AUTHOR_DATE": "2026-12-22T16:09:00Z", "GIT_COMMITTER_DATE": "2026-12-22T16:09:00Z"}
        self.test_two_runs_with_the_same_episode()

    def test_two_runs_with_different_episodes(self):
        arts = [self.make([script(i)])[0] for i in (901, 902)]
        self.assertEqual(self.both(*arts), [[], []], self.log)
        self.assertEqual({e["db_id"] for e in self.published(3, 4)}, {901, 902})

    def test_a_run_that_waited_sees_what_the_first_one_published(self):
        """GitHub gives a waiting run the commit of its trigger. It must look at main as it is now, or it makes the same episode again."""
        asked = self.main()
        self.assertEqual(self.run_all([script()]), [], self.log)
        after = self.main()
        self.assertEqual(self.make([script()], trigger=asked), (None, []))
        self.assertEqual(self.main(), after)

    def test_someone_else_changes_main_while_the_voices_render(self):
        art, _ = self.make([script()])
        self.change_main(lambda at: (at / "other.txt").write_text("kept"))
        self.assertEqual(self.finish(art), [], self.log)
        self.published(3)
        self.assertEqual(self.show("other.txt"), b"kept")

    # ---------- on your own computer ----------
    def test_unsaved_work_is_not_erased(self):
        at = self.clone()
        (at / "podcast.mjs").write_text("my work")
        (at / "episode.json").write_text(json.dumps(script()))
        r = subprocess.run([sys.executable, "podcast/bot/publish.py", "episode.json", "work"], cwd=at, capture_output=True, text=True)
        self.assertRegex(r.stderr, "::error::.*unsaved changes")
        self.assertEqual((at / "podcast.mjs").read_text(), "my work")


if __name__ == "__main__":
    unittest.main()
