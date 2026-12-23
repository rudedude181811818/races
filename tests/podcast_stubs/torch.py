"""Stands in for PyTorch in tests/test_podcast_bot.py: only the seed, which the made-up voice reads."""
seed = 0


def manual_seed(n):
    global seed
    seed = n
