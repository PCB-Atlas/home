<p align="center">
  <img src="assets/logo/pcb-atlas-animated.svg" width="96" alt="PCB Atlas logo">
</p>

<h1 align="center">PCB Atlas</h1>

<p align="center">Home page for PCB Atlas and its first project, <b>PCB 7000</b>.</p>

---

PCB 7000 is an early-stage research project to find every component in a circuit board photo and identify it, from broad family down to package and markings. This repository holds the single-page site that introduces it.

## What's on the page

- **Interactive board.** An illustrated PCB where every part is outlined in its family colour. Hover or tap a part to see what each stage would report.
- **How it works.** The two-stage approach: find and sort, then read the details.
- **Ten families.** The proposed first-pass vocabulary, which doubles as the board's colour key.
- **Progress.** A timeline of where the project stands.

## Structure

```
index.html              page markup
assets/site.css         styles, light and dark themes
assets/site.js          navigation, reveals, family key and grid
assets/board.js         board drawing, parts table and hover labels
assets/logo/            logo mark, animated logo and avatar PNG
apple-touch-icon.png    home-screen icon
```

The site is plain HTML, CSS and JavaScript with no build step. Fonts load from Google Fonts.

## Run locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Editing

- **Board parts:** edit the `PARTS` table in `assets/board.js`. Each entry sets the designator, family, label text, footprint type and position.
- **Families:** edit `FAMILIES` in `assets/board.js`. Colours are the `--f-*` variables in `assets/site.css`.
- **Progress:** edit the `timeline` list in `index.html`. Set `data-state` to `done`, `now`, `next` or `later`, and `--cur` on `.timeline-wrap` to the index of the current stage.
- **Caching:** after changing a file in `assets/`, bump the `?v=` number on its link in `index.html`.

## Logo

| File | Use |
|---|---|
| `assets/logo/pcb-atlas-animated.svg` | Looping animated logo |
| `assets/logo/pcb-atlas-mark.svg` | Static mark and favicon |
| `assets/logo/pcb-atlas-avatar.png` | 1024 × 1024 profile picture |
