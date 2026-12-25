#!/usr/bin/env python3
"""Finds natural cut points in the recordings and prints draft sections.

It looks for quiet moments (phrase ends) and picks the set of cuts that lands
on the quietest ones while keeping sections near 30 seconds.

Usage: python3 scripts/cut-sections.py [track-id ...]   (needs ffmpeg and numpy)

It only prints. Tags and approved cuts live in src/audio/sections.json.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 22050
HOP = 512
TARGET, SHORTEST, LONGEST = 30, 18, 58


def loudness(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    frames = np.lib.stride_tricks.sliding_window_view(np.frombuffer(raw, np.float32), 2048)[::HOP]
    db = 20 * np.log10(np.sqrt((frames**2).mean(1)) + 1e-6)
    width = int(0.6 * RATE / HOP)
    return db, np.convolve(db, np.ones(width) / width, "same")


def cut(path):
    db, smooth = loudness(path)
    times = np.arange(len(db)) * HOP / RATE
    # Leave out silence at the very end.
    length = min(times[-1], times[np.nonzero(db > -58)[0][-1]] + 0.3)
    half = int(5 * RATE / HOP)
    around = np.array([np.median(smooth[max(0, i - half): i + half]) for i in range(len(smooth))])
    dip = around - smooth
    quiet = [
        i for i in range(2, len(dip) - 2)
        if dip[i] > 1 and dip[i] == dip[max(0, i - 20): i + 20].max() and 12 < times[i] < length - 12
    ]
    points = [0.0, *(float(times[i]) for i in quiet), float(length)]
    value = [0.0, *(min(float(dip[i]), 12.0) for i in quiet), 0.0]
    best = [(0.0, -1)] + [(-1e9, -1)] * (len(points) - 1)
    for j in range(1, len(points)):
        for i in range(j):
            size = points[j] - points[i]
            if SHORTEST <= size <= LONGEST:
                score = best[i][0] + value[j] - ((size - TARGET) / 6) ** 2
                if score > best[j][0]:
                    best[j] = (score, i)
    if best[-1][0] < -1e8:
        return [(0.0, float(length))], db, times
    cuts, j = [], len(points) - 1
    while j >= 0:
        cuts.append(points[j])
        j = best[j][1]
    cuts.reverse()
    return list(zip(cuts, cuts[1:])), db, times


wanted = sys.argv[1:]
for track in json.loads((ROOT / "src/audio/tracks.json").read_text()):
    if wanted and track["id"] not in wanted:
        continue
    sections, db, times = cut(ROOT / "public/music" / f"{track['id']}.m4a")
    for n, (a, b) in enumerate(sections, 1):
        level = db[(times >= a) & (times < b)].mean()
        print(f"{track['id']}-{n}\t{a:.1f}\t{b:.1f}\t{b - a:.0f}s\t{level:.0f} dB")
