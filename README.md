<p align="center">
  <img src="assets/logo/pcb-atlas-animated.svg" width="88" alt="PCB Atlas logo">
</p>

<h1 align="center">PCB Atlas</h1>

<p align="center">Home page for PCB Atlas, an early-stage research project to recognize every component on a circuit board.</p>

<p align="center"><a href="https://pcb-atlas.github.io/home/">pcb-atlas.github.io/home</a></p>

## Run locally

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000>. Plain HTML, CSS and JavaScript, no build step. three.js loads from jsDelivr.

Tests (layout math):

```bash
node tests/layout.test.mjs
```

## Files

| Path | Contents |
|---|---|
| `index.html` | Page markup and progress timeline |
| `assets/site.css` | Styles and family colors (`--f-*`) |
| `assets/site.js` | Navigation, family key and grid |
| `assets/board.js` | `PARTS` and `FAMILIES` tables, flat SVG board (fallback without WebGL) |
| `assets/3d/` | 3D board: scene, layer textures, part models, hover and controls |
| `assets/logo/` | Logo mark, animated logo, avatar PNG |

## Updating

- **Progress:** in `index.html`, set each node's `data-state` (`done`, `now`, `next`, `later`) and `--cur` on `.timeline-wrap` to the current stage index.
- **Assets:** after editing a file in `assets/`, bump its `?v=` number in `index.html` (3D submodules are versioned in the import map there).
- **Deploy:** pushing to `main` publishes to GitHub Pages.
