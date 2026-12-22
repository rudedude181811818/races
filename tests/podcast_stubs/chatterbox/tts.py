"""A made-up voice for tests/test_podcast_bot.py: a humming tone, one pulse for each word. VOICE sets what goes wrong."""
import json, os
import numpy as np
import torch

TEST = {"word_s": 0.38, "crash_line": None, "silent": False, "silent_first_try": False, **json.loads(os.environ.get("VOICE", "{}"))}


class ChatterboxTTS:
    sr = 24000

    @classmethod
    def from_pretrained(cls, device):
        return cls()

    def generate(self, text, audio_prompt_path, exaggeration, cfg_weight):
        assert os.path.exists(audio_prompt_path) and (exaggeration, cfg_weight) == (0.55, 0.4), "the approved voice recipe changed"
        line = torch.seed % 1000 - 7
        if line == TEST["crash_line"]:
            raise RuntimeError("made-up crash of the voice")
        t = np.arange(int(self.sr * TEST["word_s"] * len(text.split()))) / self.sr
        sound = 0.2 * np.sin(2 * np.pi * 180 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * t / TEST["word_s"]))
        if TEST["silent"] or (TEST["silent_first_try"] and torch.seed < 1000):
            sound = sound * 0
        return sound.astype("float32").reshape(1, -1)
