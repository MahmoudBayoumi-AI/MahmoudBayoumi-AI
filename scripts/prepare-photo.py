#!/usr/bin/env python3
"""Rebuild the 40x40 portrait grid the header card is drawn from.

Reads assets/photo.jpg (a head-and-shoulders square) and writes assets/grid.json:
40 rows of 40 values between 0 and 1. Each value is how solid that square is
drawn, so the header reads as a portrait made of contribution squares.

Usage: python3 scripts/prepare-photo.py
"""
import json
import math
import os

from PIL import Image, ImageFilter, ImageOps

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(HERE, "assets", "photo.jpg")
OUT = os.path.join(HERE, "assets", "grid.json")
N = 40

# how much of the original darkness survives, per square
GAMMA = 1.35
BLUE_DAMPING = 0.20      # the photo was shot against a blue window
VIGNETTE_START = 0.78    # fraction of the radius where the fade begins


def main():
    im = Image.open(SRC).convert("RGB").resize((N, N), Image.LANCZOS)
    gray = ImageOps.grayscale(im).filter(ImageFilter.GaussianBlur(0.4))
    px, gp = im.load(), gray.load()

    vals = [gp[x, y] / 255.0 for y in range(N) for x in range(N)]
    lo, hi = min(vals), max(vals)
    span = (hi - lo) or 1.0

    grid = []
    for y in range(N):
        row = []
        for x in range(N):
            r, g, b = px[x, y]
            t = (gp[x, y] / 255.0 - lo) / span
            v = (1.0 - min(1.0, max(0.0, t))) ** GAMMA
            if (b - max(r, g)) > 10 and b > 60:   # blue window, not him
                v *= BLUE_DAMPING
            # soften the corners so the portrait sits inside the card
            dx = (x + 0.5) / N * 2 - 1
            dy = (y + 0.5) / N * 2 - 1
            rad = math.sqrt(dx * dx + dy * dy) / math.sqrt(2)
            if rad > VIGNETTE_START:
                v *= max(0.0, 1.0 - (rad - VIGNETTE_START) / (1.0 - VIGNETTE_START)) ** 1.5
            row.append(round(max(0.0, min(1.0, v)), 3))
        grid.append(row)

    with open(OUT, "w") as f:
        json.dump(grid, f, separators=(",", ":"))
    print(f"wrote {OUT}: {N}x{N} grid")


if __name__ == "__main__":
    main()
