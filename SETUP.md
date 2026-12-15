# Profile README, built out of squares

Every card in this README is an SVG drawn by a script. Each one is a grid of
squares: the portrait, the name, the stack, the numbers, the language bar. The
animation lives inside the SVG, which is the only way a GitHub README can move
without JavaScript.

Nothing here is typed by hand. `scripts/fetch-stats.mjs` reads the numbers from
the GitHub API, `scripts/render.mjs` draws the cards from those numbers, and a
daily workflow runs both so the profile is never out of date.

## What is in the box

```
config.json                     what the cards say: name, projects, stack, links
stats.json                      the numbers, written by the fetch script
assets/photo.jpg                the head-and-shoulders square
assets/grid.json                the 40x40 portrait grid, from prepare-photo.py
scripts/fetch-stats.mjs         pulls commits, repos, PRs, contributions, languages
scripts/render.mjs              draws 12 cards in dark and light, and the README
scripts/prepare-photo.py        rebuilds the portrait grid from a new photo
cards/                          the drawn SVGs, light and dark
.github/workflows/update.yml    daily redraw at 04:17 UTC
README.md                       generated, do not edit by hand
```

## Putting it on GitHub

The repository name has to match the username exactly, or GitHub will not show
the README on the profile page.

1. Create a **public** repository called `MahmoudBayoumi-AI`.
2. Copy everything in this folder into it, including the `.github` folder.
3. Push. The cards are already drawn, so the profile looks finished immediately.
4. Open Actions and run **redraw profile cards** once by hand to confirm the
   workflow can commit. After that it runs itself every morning.

If you would rather not run the daily job, delete `.github/workflows/update.yml`.
Everything else still works; the numbers just stop moving until you run the two
scripts yourself.

## Changing what the cards say

Everything is in `config.json`.

- `nameSquares` is the name drawn in squares. Keep it short, uppercase, and to
  letters only, since the font is a 5x7 grid.
- `about` is the git log, one line per commit. Six lines reads best.
- `projects` are the project cards, in order. Each needs `name`, `line`, `meta`
  and `url`. The whole card is the link.
- `stack` is three groups of five. Longer groups will run off the card.
- `links` are the four buttons at the bottom.

After editing, run:

```bash
node scripts/render.mjs
```

That redraws every card and rewrites `README.md`. It does not touch the numbers.

## Changing the photo

The header draws a 40x40 grid from `assets/photo.jpg`. A square head-and-shoulders
shot works best, plain background, face centred, chin around two thirds down.
Then:

```bash
python3 scripts/prepare-photo.py   # needs Pillow
node scripts/render.mjs
```

The script treats blue-dominant pixels as background, because the original photo
was shot against a blue window. A different photo may need that rule removed.

## Restoring the old README

`backup/README-2026-12-15.md` is the README that was on the profile before this
one, byte for byte, from commit 4644e5b. To go back, copy it over `README.md`,
delete `cards/` and `stats.json`, and push. That is the whole restore.

## Two things worth knowing

GitHub caches images aggressively. A card that looks stale in your browser is
usually the cache, not the build; a hard reload shows the current file.

The dark and light versions are chosen with `<picture>` and `prefers-color-scheme`,
which GitHub supports. If both versions ever show up stacked, the `<picture>`
wrapper was lost while editing the README.
