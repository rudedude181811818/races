"""Stands in for torchaudio in tests/test_podcast_bot.py."""
import soundfile


def save(path, sound, rate):
    soundfile.write(path, sound.reshape(-1), rate, subtype="FLOAT")
