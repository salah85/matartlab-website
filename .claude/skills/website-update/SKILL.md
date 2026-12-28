---
name: website-update
description: Update matartlab.com (salah85/matartlab-website, static site on GitHub Pages) - add gallery pictures from the generators, switch creators or series on/off, add or change online creators, edit texts in English and German. Use for any change to the MatArt Lab website.
---

# matartlab.com

The repo's CLAUDE.md is the reference (where things are, rules). This is the working loop.

## Switch something on or off
`assets/js/config.js`, `true`/`false`. Never delete content to hide it.

## Add gallery pictures
1. Render: `MATART_LAB=../matart-lab python3 tools/render_gallery.py <generator> jobs.json`
   (jobs: `[[preset, {overrides}, fraction or null, "series-name-picture"], ...]`) -> `raw/`.
2. Look at every picture (cut-off, blank, repeated, off-centre). Off-centre drawings:
   `python3 tools/fit_center.py raw/x.jpg`.
3. `python3 tools/watermark.py raw/*.jpg` -> `assets/img/gallery/` (1080) + `assets/img/thumbs/` (540).
4. Append entries **at the end** of `window.MatArtGallery` in `gallery-data.js` with `en` and `de` titles
   (`MatArtFeatured` uses list positions; appending keeps them valid). Update `MatArtFeatured` only if asked.
5. Switch the series on in `config.js`.

## Online creators (`assets/js/creators.js`)
- Shape: `C.push({id, icon, name, info, params, presets, random, create(ctx, W, P) -> {step()}})`;
  `step()` returns progress 0..1; `P._fast` draws the final picture at once.
- Keep shapes in sync with the apps (big data in `circles-shapes.js`, `knot-shapes.js`).
- Names, info, param labels: both `en` and `de`.

## Test before pushing
```bash
python3 tools/check_page.py "create.html#<id>" out.png 5          # creator
python3 tools/check_page.py index.html home.png 4 full scroll     # home page
```
No console errors, and look at the screenshot. For a creator: every preset side by side, mid-animation,
finished, download (full size + watermark), German version.

## Push and confirm
Push to `main`; GitHub Pages publishes in 1-2 minutes. Open the live page once to confirm.

## Never
- Fill in the Impressum/privacy name and address (placeholders on purpose).
- Add cookies, trackers, analytics or external scripts/fonts (a GoatCounter counter needs the owner's code).
