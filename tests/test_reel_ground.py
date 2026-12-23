"""The 3D film's ground when the camera looks steeply down. Flat made-up land, no network, no elevation tiles."""
import json, math, os, sys, tempfile, unittest
from pathlib import Path

import numpy as np

KIT = Path(__file__).resolve().parent.parent / "reels/kit3d"
work = tempfile.TemporaryDirectory()
os.environ["NUMBA_CACHE_DIR"] = work.name
Path(work.name, "race.json").write_text(json.dumps({"bounds": [39.0, 38.9, -106.1, -106.0]}))
os.chdir(work.name)  # the kit reads race.json from the folder it is started in
sys.path.insert(0, str(KIT))
import engine

ALT, EMPTY = 1000.0, 1e8


def look(top, rows, step):
    """Distance to flat ground for each row of a picture that starts at angle `top` and goes down `step` a row."""
    Z = np.empty((rows, 3), np.float32)
    land = np.zeros((400, 400), np.float32)
    engine.march(Z, land, np.zeros((60, 60), np.float32), np.zeros(2, np.float32), 200.0, 200.0, ALT, 0.0, 0.01, top, step, 100.0, 60000.0)
    return Z


class Ground(unittest.TestCase):
    def test_a_picture_that_reaches_past_straight_down_keeps_its_ground(self):
        step = math.radians(0.25)
        for past in (0.1, 2, 10):
            Z = look(math.radians(-30), int((60 + past) / 0.25) + 2, step)
            self.assertFalse((Z > EMPTY).any(), f"{past} degrees past straight down: {(Z > EMPTY).mean():.0%} of the picture is empty")

    def test_ordinary_angles_are_right(self):
        step = math.radians(0.5)
        Z = look(math.radians(-10), 140, step)
        for j in (0, 40, 100, 139):
            want = ALT / math.tan(math.radians(10) + j * step)
            self.assertAlmostEqual(float(Z[j, 1]), want, delta=max(8, want * 0.01))

    def test_the_sky_stays_empty(self):
        self.assertTrue((look(math.radians(20), 30, math.radians(0.5)) > EMPTY).all())


if __name__ == "__main__":
    unittest.main()
