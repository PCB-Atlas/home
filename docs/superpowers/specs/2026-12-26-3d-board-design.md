# 3D board for the PCB Atlas home page

## Intent

Replace the flat illustrated board on the home page with a realistic, rotatable 3D board, in the spirit of the LAB Pocket Computer case study (https://lab-pocket-astra.rameadows.chatgpt.site/): a populated board shown in an exploded layer view, dragged to rotate, on a quiet white page. The board should look like a polished render of real hardware, and it should still do the board's job on this site: show what PCB Atlas recognizes, part by part.

## Goals

- A 3D board built from the existing parts table (29 parts, ten families), with real-looking components: chip bodies, metal terminations and pins, electrolytic cans, headers, USB shell, terminal block, buttons.
- An exploded layer view: components and top solder mask, top copper, FR4 core, bottom copper, bottom mask. A spacing control and an assembled/exploded toggle.
- Drag to rotate, plus zoom in, zoom out and reset buttons.
- Keep today's behavior: hover or tap a part for its label, family color outlines, the color key under the board, and family tiles that highlight their parts.

## Non-goals

- Photo-real textures from a real board design. This is option 1; a real design (option 3) can be swapped in later.
- Physics, animation beyond a short intro and hover feedback, or a 3D view of anything other than the hero board.

## Anti-goals

- Hijacking page scroll. Scrolling was already a complaint once; the canvas must never trap the wheel or a vertical swipe.
- A slow page. The 3D code and assets should stay well under 1 MB on top of today's page, with no large image files.
- Losing what works: hover labels, family colors and the key must keep working.

## Constraints

- Static site on GitHub Pages, no build step. Libraries load from a CDN at an exact version.
- Works in light and dark mode, on desktop and phones.
- Respects reduced motion.

## Approaches

1. **Our own board in 3D (chosen).** Model the existing board in three.js from the `PARTS` table. Looks like a clean product render, needs no outside files and has no licensing questions.
2. **A real open-hardware board.** Use a published KiCad design's layer renders and 3D model. Most realistic, but needs KiCad exports, attribution, and remapping the labels to real parts.
3. **Your own board later.** Ship option 1 now and swap in exports of a board you design once it exists.

Option 1 was chosen, built so option 3 can replace the textures and models later.

## Design

**Library.** three.js 0.160.0 from jsDelivr through an import map, with `OrbitControls` and `RoomEnvironment` from its examples.

**Board and layers.** The board is a slab 960 × 560 units, matching today's drawing coordinates, about 16 units thick. Layer textures are drawn at load from data already in `board.js`:
- Top mask: solder-mask green with silkscreen, pads and vias (today's SVG drawing, without the parts).
- Top and bottom copper: the trace routes drawn in copper on a transparent layer.
- Core: FR4 tan.
- Bottom mask: plain mask with a few vias.

In exploded view the layers separate vertically, and the components sit on the top mask.

**Components.** Each `PARTS` type gets a small 3D builder: boxes with metal end caps for chips, a body and gull-wing pins for the QFP and SOIC parts, a cylinder can with a polarity band for electrolytics, gold square pins for the header, and so on. Materials are physically based: matte plastic, brushed metal, gold, with reflections from a room environment. A soft shadow sits under the board.

**Default view and motion.** A three-quarter isometric angle, slightly exploded. On first view the board eases from assembled to exploded over about a second. There's no other idle motion, and reduced motion skips the intro.

**Controls.** A small bar under or overlaid on the canvas holds:
- an Assembled / Exploded toggle;
- a layer-spacing slider;
- zoom in, zoom out and reset buttons;
- a "Drag to rotate" hint.

Rotation is clamped so the board never flips upside down.

**Scroll safety.** The mouse wheel scrolls the page, never zooms; zoom is buttons only. On touch, horizontal drags rotate and vertical swipes scroll the page (`touch-action: pan-y`).

**Hover and labels.** Raycasting finds the part under the pointer. The part gets a family-colored outline and a lift, and the existing tooltip shows. A tap pins the label on touch. The color key and family tiles highlight all parts of a family by tinting them and dimming the rest.

**Performance.**
- Render only when something changes: controls, hover, highlight or the intro.
- Pause when the board is off screen.
- Cap the pixel ratio at 2, and share geometry and materials across parts.

**Fallback.** Without WebGL, the current SVG board is shown as today.

**Layout.** The page layout stays as it is. The 3D canvas takes the board's current place under the headline at the same width, and the hint line and color key stay below it.

## Left to the builder

- Exact part heights, pin counts and material values.
- Whether the controls bar overlays the canvas or sits under it.
- The details of the shadow and lighting rig.
