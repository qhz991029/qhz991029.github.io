# Research project pages

Each paper lives at `/papers/<slug>/`. The directory contains a static HTML document and its media. The shared stylesheet, interactions, and locally hosted fonts in `public/papers/shared/` keep the papers visually consistent. Vite serves the same directory URL during development and preview.

## Shared layout

Use the paper title and subtitle in `.title-line`, the authors and affiliations in `.byline`, and the venue and links in `.resources`. Keep the comparison figure immediately below the title block. Place each section title and its opening paragraph together in `.section-heading`. Use the same anchor names for the wide navigation and compact menu.

The palette and typography live in `public/papers/shared/paper.css`. Newsreader sets titles, Inter sets body text, and IBM Plex Mono sets numeric labels. Use the warm paper background, terracotta accent and sage comparison bars across papers. Match the viewer background to the exported frames. Keep the original colors of input photographs and apply the same material to both meshes.

## Adding a paper

1. Create `public/papers/<slug>/index.html` and a sibling `media/` directory. Use lowercase letters, digits and hyphens for the slug. Start with the Align-VAE markup. Keep the shared stylesheet, script, SVG symbols and figure dialog. Replace the metadata, links, author list, paper content, citation and social image. Remove any unused sections and navigation links.
2. Use `projectPage: "/papers/<slug>/"` in the publication’s `links` and set the optional top-level `featuredImage` to its cover. Keep the paper link. Add a project link to the corresponding news item if appropriate.
3. Run `npm run dev`, then `npm run build` and `npm run preview`. Open the paper directly, refresh it and test the links from Home and Publications. Check playback, reduced motion, mobile touch controls and citation copying.

## Optional sections

- **Turntables** — Each `data-turntable` has its own controls. For each `data-shot` provide a `<key>.mp4` loop, a matching `<key>.webp` poster and a `<key>-thumb.webp` thumbnail. The optional center button shows the color reference in `<key>-reference.webp`. Use the same orthographic camera, lighting and material for generation and reconstruction. One silent 12:5 H.264 orbit keeps both sides in sync. Use the original geometry without baking a divider or UI into the frames. Start the poster at frame zero.
- **Source geometry** — The optional left-hand switch uses `data-reference` as a filename suffix. For `-original`, include both `<key>-original.webp` and `<key>-original.mp4`. The right view, camera paths, material, timebase and framing must match the default pair.
- **Interaction** — Drag to rotate, scroll to zoom, and right-drag or Shift-drag to pan. Buttons work on touch screens. Double click or press 0 with the stage focused to reset. Each side has its own clipping region, and the two views share the same transform. The player magnifies rendered frames, so render enough pixels for your target zoom level.
- **Results** — Render the full results as HTML tables so the numbers are readable without JavaScript. The Align-VAE example uses `data-bench` to connect the tables to three grouped vertical plots. `measurements()` snapshots a table before sorting. `columns()` draws each category from zero on a shared linear scale with a value above each bar. Give proportions, percentages and percentage-point changes distinct units. The scale limit must cover every value. For a different paper, reuse the renderer and build a small adapter for that paper’s rows, labels and units.
- **Ablations** — The cumulative study reads the five variants from the results table. Each step button highlights a bar and shows the change from the previous variant. Metric buttons switch the vertical axis. Keep the sample counts, uncertainty and training schedules next to the chart.
- **Attention example** — `probe.js`, `probe-data.js` and `probe.css` are specific to Align-VAE. Remove the section and these assets from new papers unless they provide corresponding measurements. The browser draws the point cloud and the synchronized volume slice locally.
- **Citation** — Keep the displayed code and downloadable citation in sync with the source. Check the copy button on HTTP and the local file version. For exact exports, escape trailing spaces before line breaks as `&#32;` in the HTML and preserve the original bytes in the .bib file.
- **Links** — Put non-interactive venue or review text in the `review` span before the actions. Use anchors only for available links.

Keep raw meshes, checkpoints, evaluation records, preview-only selection galleries and machine paths outside the public folder. Only the web media need to ship.
