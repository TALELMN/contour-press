# Contour Press

An interactive studio for making prints of imaginary landscapes. Start with a folded ridge, caldera, archipelago, dune field or pair of summits. Shape the terrain, change the ink, then download a self-contained SVG or a 3600 × 2640 PNG.

![The Contour Press interface with a folded mountain ridge drawn in black ink over a vermilion sun](docs/studio.png)

## Run

Use Node.js 20 or newer. The application and tests have no npm dependencies.

```sh
npm run dev
```

Open [the studio on localhost](http://127.0.0.1:4309/). To serve from another port, set the `PORT` environment variable. Run `npm test` to exercise the geometry and export pipeline. Run `npm run build` to copy the static application into `dist/`. Host that directory at any URL, including a nested path. Use an HTTP server to load the browser modules.

## Using the studio

- **Seed** chooses a repeatable variation of a landform. Enter a number from 1 through 999999 or shuffle it.
- **Roughness** adjusts both the strength and fine detail of terrain variation. **Contour levels** sets the number of evenly spaced elevations to trace. One level can produce several paths when peaks split apart.
- **Relief** stacks the slices at an oblique angle. **Elevation** adjusts the vertical exaggeration. **Plan** looks straight down and emphasizes every fifth contour in the accent ink.
- **Zoom** magnifies the preview up to 400%. Drag or use the arrow keys with the preview focused to pan. Click the current percentage to fit the entire print.
- **Copy link** includes every print setting. Zoom and pan only affect the preview. The original view can be restored using **Reset**.
- **Export** offers vector SVG, high-resolution PNG and the browser’s print dialog. For a physical print, use landscape orientation and turn off browser headers and footers.

## Geometry

1. [Terrain](site/terrain.js) combines analytic landforms with a seeded, warped field. Six rotated octaves of interpolated value noise introduce variation at different scales. The boundary falls to zero so positive contour levels close inside the sheet.
2. [Contours](site/contours.js) samples a 201 × 151 grid using marching squares. For alternating corner signs the sign of the bilinear determinant resolves which branches connect. Each shared grid edge has one integer address. Traversing those addresses stitches adjacent segments into continuous lines without coordinate tolerances.
3. [Plate](site/plate.js) projects the rings into the selected view. Even-odd fills preserve holes in the caldera. Relief is a layered paper model and can hide lower lines behind higher slices. The renderer limits vertical rise to keep the artwork inside its registration marks.
4. [Studio](site/app.js) caches the field and the contours separately. Palette and projection changes reuse both. The preview and exports use the same SVG, including the print settings as metadata. A canvas rasterizes the SVG only for PNG export.

All terrain is synthetic. The ticks belong to the print layout and have no geographic units. Everything runs in the browser. Shared links contain the parameters directly in their query strings.

## Credits

A TAL3L project for Talel Manai, developed with OpenAI Codex. The interface uses locally bundled [Archivo](site/fonts/OFL-Archivo.txt) and [IBM Plex Mono](site/fonts/OFL-IBM-Plex-Mono.txt) under the SIL Open Font License.
