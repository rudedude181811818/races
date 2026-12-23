"""How the Reel robot reads its job list and files: once, patient with a busy server, clear when it gives up. No network."""
import io, json, sys, unittest, urllib.error
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "reels/bot"))
import run


def http(code, headers=None):
    return urllib.error.HTTPError("https://x.example/", code, "busy", headers or {}, None)


class Read(unittest.TestCase):
    def ask(self, answers, call):
        self.waits = []
        answers = [io.BytesIO(json.dumps(a).encode()) if isinstance(a, list) else a for a in answers]
        with mock.patch("urllib.request.urlopen", side_effect=answers) as self.net, mock.patch("time.sleep", self.waits.append), mock.patch("builtins.print"), \
                mock.patch.dict("os.environ", {"DONE_DIR": "/nowhere"}):
            return call()

    def test_reads_once_when_the_database_answers(self):
        self.assertEqual(self.ask([[{"id": 7}]], run.next_job)["id"], 7)
        self.assertEqual((self.net.call_count, self.waits), (1, []))

    def test_one_urgent_job_goes_before_older_ones(self):
        jobs = [{"id": 7}, {"id": 20}]
        with mock.patch.dict("os.environ", {"REEL_JOB": "20"}):
            self.assertEqual(self.ask([jobs], run.next_job)["id"], 20)
        with mock.patch.dict("os.environ", {"REEL_JOB": "21"}):
            self.assertIsNone(self.ask([jobs], run.next_job))
        with mock.patch.dict("os.environ", {"REEL_JOB": ""}):
            self.assertEqual(self.ask([jobs], run.next_job)["id"], 7)

    def test_listening_only_takes_plain_file_names(self):
        import listen
        self.assertEqual(listen.names(["2026-12-24-seasons-fly7.mp4"]), ["2026-12-24-seasons-fly7.mp4"])
        for bad in ([], ["../library/x.mp4"], ["https://x.example/a.mp4"], ["a..mp4"], ["a.mp4?x=1"], ["a.json"]):
            with self.assertRaises(ValueError):
                listen.names(bad)

    def test_waits_longer_each_time(self):
        job = self.ask([http(503), TimeoutError("slow"), http(429), ConnectionResetError("cut"), [{"id": 7}]], run.next_job)
        self.assertEqual(job["id"], 7)
        for got, want in zip(self.waits, (15, 30, 60, 120), strict=True):
            self.assertTrue(want * 0.8 <= got <= want, self.waits)

    def test_waits_as_long_as_the_server_asks(self):
        self.ask([http(429, {"Retry-After": "90"}), http(503, {"Retry-After": "soon"}), http(429, {"Retry-After": "99999"}), [{"id": 7}]], run.next_job)
        self.assertEqual((self.waits[0], self.waits[2]), (90, 300))
        self.assertLessEqual(self.waits[1], 30)

    def test_gives_up_with_one_clear_line(self):
        with self.assertRaises(SystemExit) as e:
            self.ask([http(503)] * 6, run.next_job)
        self.assertEqual(e.exception.code, "::error::No Reel was looked for, the next run tries again. reel_jobs failed after 6 tries: HTTP 503")

    def test_wrong_key_or_address_is_not_tried_again(self):
        with self.assertRaisesRegex(RuntimeError, "kit.tgz failed after 1 try: HTTP 404"):
            self.ask([http(404)], lambda: run.get("https://x.example/kit.tgz?a=1"))


if __name__ == "__main__":
    unittest.main()
