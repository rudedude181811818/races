"""Small Reel scripts: what the checker must refuse, and what the checks on a finished video must catch. No network, no voice model."""
import copy, datetime, json, subprocess, sys, tempfile, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "reels/bot"))
import qc, run, script

DAY = datetime.date(2026, 12, 23)
GOOD = script.load("hardrock-over-50")


class Checker(unittest.TestCase):
    def refuse(self, change, reason):
        s = copy.deepcopy(GOOD)
        change(s)
        bad = script.problems_in(s, DAY)
        self.assertTrue(any(reason in b for b in bad), f"{reason!r} not in {bad}")

    def test_every_script_in_the_repo_is_good(self):
        for f in script.SCRIPTS.glob("*.json"):
            self.assertEqual(script.problems_in(script.load(f.stem), datetime.date.today()), [], f.stem)

    def test_facts(self):
        self.refuse(lambda s: s["facts"][0].update(source=""), "https source")
        self.refuse(lambda s: s.update(facts=[]), "at least one fact")
        self.refuse(lambda s: s["facts"][0].pop("read"), "date its source was read")
        self.refuse(lambda s: s["scenes"][2].update(number=43), "scene 2 number: the number 43")
        self.refuse(lambda s: s["scenes"][3].update(say="And twelve were at least sixty."), "the number 12")
        self.refuse(lambda s: s.update(use_by="2026-12-01"), "has passed")

    def test_a_temperature_needs_two_pages(self):
        """Wasatch 2022: the race's story said 105 degrees, the weather station 107."""
        heat = {"claim": "It was 107 degrees", "source": "https://www.a.com/x", "read": "2026-12-22"}
        self.refuse(lambda s: s["facts"].append(heat), "temperature needs a second page")
        self.refuse(lambda s: s["facts"].append({**heat, "claim": "87 F at the airport"}), "temperature needs a second page")
        self.refuse(lambda s: s["facts"].append({**heat, "second": "https://a.com/y"}), "temperature needs a second page")
        self.refuse(lambda s: s["facts"].append({**heat, "claim": "It was hot", "second": "http://b.org"}), "second must be")
        s = copy.deepcopy(GOOD)
        s["facts"].append({**heat, "second": "https://b.org/y"})
        self.assertEqual(script.problems_in(s, DAY), [])

    def test_every_number_has_its_page(self):
        for f in script.SCRIPTS.glob("*.json"):
            rows = script.number_sources(script.load(f.stem))
            self.assertTrue(rows)
            self.assertEqual([r for r in rows if not r["source"]], [], f.stem)
        heat = next(r for r in script.number_sources(script.load("wasatch-smoke-142-out")) if r["number"] == "107")
        self.assertIn("ksl.com", heat["source"])
        self.assertIn("scene 1 voice", heat["where"])
        self.assertIn("caption", heat["where"])
        s = copy.deepcopy(GOOD)
        s["scenes"][2]["number"] = 4321
        self.assertIsNone(next(r for r in script.number_sources(s) if r["number"] == "4321")["source"])

    def test_promises(self):
        def cap(t):
            return lambda s: s["post"].update(caption=s["post"]["caption"] + " " + t)
        self.refuse(cap('Comment "PLAN" and I will send it.'), "PLAN")
        self.refuse(cap("Comment the word PLAN below."), "PLAN")
        self.refuse(cap("Miss a run and the plan changes."), "missed run")
        self.refuse(cap("Your plan adapts to you."), "changes by itself")
        self.refuse(cap("The link is in our bio."), "App Store")
        self.refuse(cap("Unlimited chat with your coach."), "daily limit")
        self.refuse(cap("Now $4.99."), "price")
        self.refuse(lambda s: s["post"].update(first_comment="Like Western States?"), "permission")
        self.refuse(lambda s: s["scenes"][4].update(say="Skipped a run? No problem at all."), "missed run")

    def test_words_and_length(self):
        self.refuse(lambda s: s["scenes"][0]["lines"].append(["This line is much too long for a phone", 120]), "Shorten it")
        self.refuse(lambda s: s["scenes"][0].update(lines=[["one", 170]] * 4), "high together")
        self.refuse(lambda s: s["scenes"].__delitem__(slice(1, 3)), "seconds long")
        self.refuse(lambda s: [x.update(say=x["say"] + " And that is a very long way to go for anyone at all.") for x in s["scenes"]], "seconds long")
        self.refuse(lambda s: s["scenes"][2].update({"from": "Nowhere"}), "not a waypoint")
        self.refuse(lambda s: s.update(course="../secrets"), "no course called")
        self.refuse(lambda s: s.update(end_card="yes"), "true or false")

    def test_end_card_yes_or_no(self):
        s = copy.deepcopy(GOOD)
        self.assertEqual(script.expand(s)["scenes"][-1]["type"], "app")
        s["end_card"] = False
        s["scenes"][2]["say"] += " Every one of them, in the high mountains of Colorado, over the very same trail."
        self.assertEqual(script.problems_in(s, DAY), [])
        self.assertEqual(script.expand(s)["scenes"][-1]["type"], "end")

    def test_job_by_name(self):
        small, cfg, bad = script.from_job({"style": "3d", "script": "hardrock-over-50"})
        self.assertEqual((bad, cfg["name"], cfg["length_s"]), ([], "Hardrock 100", [20, 28]))
        old = {"style": "3d", "waypoints": []}
        self.assertEqual(script.from_job(old), (None, old, []))
        for name in ("nope", "../../etc/passwd"):
            with self.assertRaises(ValueError):
                script.from_job({"script": name})

    def test_open_ending(self):
        job = {"style": "3d", "script": "hardrock-over-50"}
        phone, opened = script.from_job(job)[1]["scenes"], script.from_job({**job, "ending": "open"})[1]["scenes"]
        self.assertNotIn("open", phone[-1])
        self.assertEqual((opened[-1]["open"], opened[-1]["lines"], opened[-1]["say"]), (True, opened[-2]["lines"], phone[-1]["say"]))
        self.assertEqual(opened[:-1], phone[:-1])
        self.assertTrue(script.from_job({**job, "ending": "loud"})[2])

    def test_a_bad_script_is_answered_not_rendered(self):
        with tempfile.TemporaryDirectory() as d:
            job = Path(d, "job.json")
            job.write_text(json.dumps({"id": 5, "name": "x", "config": {**GOOD, "style": "3d", "facts": []}}))
            old, run.OUT, argv = run.OUT, Path(d, "out"), sys.argv
            sys.argv = ["run.py", str(job)]
            try:
                run.main()
            finally:
                run.OUT, sys.argv = old, argv
            r = json.loads(Path(d, "out/5.json").read_text())
            self.assertFalse(r["ok"])
            self.assertIn("at least one fact", " ".join(r["problems"]))

    def test_spoken_numbers(self):
        for said, want in {"In nineteen eighty-one": "1981", "twenty eleven": "2011", "two thousand and one": "2001", "a hundred and forty-seven": "147",
                           "six hundred and fifty-six": "656", "ten thousand feet": "10000", "forty-seven hours": "47"}.items():
            self.assertEqual(script.numbers(said), {want}, said)
        self.assertEqual(script.numbers("Fifty-four of a hundred and sixty-six"), {"54", "166"})

    def test_words_under_the_buttons(self):
        """textcheck.look alone, without the film kit."""
        import numpy, types  # numpy first: patch.dict forgets what was imported inside it
        from unittest import mock
        sys.path.insert(0, str(script.HERE.parent / "kit3d"))
        film = types.SimpleNamespace(Text=types.SimpleNamespace(t=None, num=None), CREAM=0)
        with mock.patch.dict(sys.modules, {"film": film}):
            import textcheck
        self.assertEqual(textcheck.look([("a", (96, 300, 984, 400)), ("b", (96, 1500, 950, 1530))]), [])
        self.assertIn("Instagram's buttons", textcheck.look([("c", (96, 1200, 990, 1240))])[0])
        self.assertIn("safe area", textcheck.look([("d", (96, 1590, 500, 1630))])[0])
        self.assertIn("safe area", textcheck.look([("e", (60, 300, 900, 400))])[0])  # too close to the side of a tall phone


class Finished(unittest.TestCase):
    """Made-up 21 second films, each with one thing wrong."""
    MOVE = "testsrc2=s=270x480:r=30:d=21,scale=1080:1920:flags=neighbor,drawbox=x=80:y=250:w=800:h=300:color=white:t=fill"
    SOUND = "sine=f=300:d=21"

    def film(self, extra="", sound=SOUND):
        f = Path(self.dir.name, "v.mp4")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", self.MOVE + extra, "-f", "lavfi", "-i", sound, "-c:v", "libx264", "-preset", "ultrafast", "-b:v", "3M", "-pix_fmt", "yuv420p", str(f)], check=True)
        return " | ".join(qc.picture_problems(f, [[0, 10], [10, 21]], [20, 28]))

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()

    def tearDown(self):
        self.dir.cleanup()

    def test_good_film(self):
        self.assertEqual(self.film(), "")

    def test_bad_films(self):
        self.assertIn("black picture from 5", self.film(",drawbox=t=fill:color=black:enable='between(t,5,5.5)'"))
        self.assertIn("stands still from 1", self.film(",loop=loop=60:size=1:start=360,trim=duration=21"))
        self.assertIn("first frame: the lower half", self.film(",drawbox=y=600:h=1320:t=fill:color=gray:enable='lt(t,0.1)'"))
        self.assertIn("first frame: no words", self.film(",drawbox=y=0:h=900:t=fill:color=gray:enable='lt(t,0.1)'"))
        self.assertIn("must be 1080x1920", self.film(",scale=540:960"))
        self.assertIn("must be 20 to 28", self.film(",trim=duration=12", "sine=f=300:d=12"))
        self.assertIn("no sound from 8", self.film("", self.SOUND + ",volume=0:enable='gt(t,8)'"))

    def test_sound(self):
        GOOD_SOUND = "sine=f=300:d=21,volume=7dB,afade=t=out:st=20:d=1"  # about -15 LUFS
        f = Path(self.dir.name, "v.mp4")
        self.film(sound=GOOD_SOUND)
        self.assertEqual(qc.sound_problems(f, 19.5)[1], [])
        self.assertFalse(qc.main([f]))
        self.assertIn("the voice ends at 20.9", " ".join(qc.sound_problems(f, 20.9)[1]))
        for sound, why in {"sine=f=300:d=21,volume=-9dB,afade=t=out:st=20:d=1": "loudness", GOOD_SOUND.split(",afade")[0]: "cut off at the end",
                           "sine=f=300:d=21,volume=18dB,volume=enable='gt(t,1)':volume=-14dB,afade=t=out:st=20:d=1": "crackle",
                           "anullsrc=d=21": "loudness"}.items():
            self.film(sound=sound)
            self.assertIn(why, " ".join(qc.sound_problems(f)[1]), sound)
            self.assertTrue(qc.main([f]))
        self.assertEqual(json.loads(json.dumps(qc.sound_problems(f)[0], allow_nan=False))["peak_db"], None)
        self.assertTrue(qc.main([]))

    def test_listening_reads_the_sound_of_a_film(self):
        import listen
        self.film()
        voice = listen.sound(Path(self.dir.name, "v.mp4"))
        self.assertAlmostEqual(len(voice) / 16000, 21, delta=0.1)
        self.assertGreater(abs(voice).max(), 0.05)
        self.assertEqual(listen.measure(Path(self.dir.name, "v.mp4"))["size"], [1080, 1920])

    def test_a_full_config_keeps_the_loose_checks(self):
        """Jobs that are not made from a small script have no length_s and read their own speech less strictly."""
        import types
        from unittest import mock
        word = types.SimpleNamespace(text=" Hello there runners", words=[])
        whisper = types.SimpleNamespace(WhisperModel=lambda *a, **k: types.SimpleNamespace(transcribe=lambda *a, **k: ([word], None)))
        sound = types.SimpleNamespace(read=lambda *a, **k: ([], 16000))
        self.film()
        cfg, work = {"scenes": [{"say": "Hello there runners"}]}, Path(self.dir.name)
        with mock.patch.dict(sys.modules, {"faster_whisper": whisper, "soundfile": sound}), mock.patch.object(run, "ROOT", work):
            facts, bad, _ = run.check(cfg, work / "v.mp4", [[0, 21]], flat_check=False)
            self.assertEqual(facts["speech_match"], 1)
            self.assertFalse([b for b in bad if "loudness" not in b and "cut off" not in b], bad)
            strict = run.check({**cfg, "length_s": [22, 28]}, work / "v.mp4", [[0, 21]], flat_check=False, script=True)[1]
            self.assertIn("must be 22 to 28", " ".join(strict))

    def test_voice(self):
        scenes, times = [{"say": "In nineteen eighty-one, nobody finished."}, {"say": "Would you have packed a light?"}], [[0, 3], [3, 5]]
        heard = [(.2, .5, " In"), (.5, 1, " 1981,"), (1, 1.6, " nobody"), (1.6, 2.2, " finished.")]
        rest = [(3.1 + i * .2, 3.3 + i * .2, w) for i, w in enumerate("Would you have packed a light?".split())]
        self.assertEqual(qc.voice_problems(scenes, times, heard + rest)[1], [])
        self.assertEqual(len(qc.voice_problems(scenes, times, heard)[1]), 1)
        self.assertEqual(len(qc.voice_problems(scenes, times, rest + heard)[1]), 0)
        self.assertEqual(len(qc.voice_problems(scenes[::-1], times, heard + rest)[1]), 2)
        # Second listen, for a model that stopped early: it saves a scene that says its line, not a silent or wrong one.
        said = lambda a, b: " ".join(w for x, y, w in heard + rest if a <= (x + y) / 2 < b)
        self.assertEqual(qc.voice_problems(scenes, times, heard, said)[1], [])
        self.assertEqual(len(qc.voice_problems(scenes, times, heard, lambda a, b: "")[1]), 1)
        self.assertEqual(len(qc.voice_problems(scenes[::-1], times, heard, said)[1]), 2)


if __name__ == "__main__":
    unittest.main()
