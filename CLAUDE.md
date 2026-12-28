# matartlab.com

Static website for the MatArt Lab channel: gallery, online studio (image creators), about, legal pages,
in English and German. Plain HTML/CSS/JS, no build step, hosted on GitHub Pages from `main`
(the `CNAME` file sets matartlab.com). A push to `main` is live within a minute or two.

## Where things are

- `assets/js/config.js`: **on/off switches** for creators, gallery series and single pictures. To hide or
  show something, change `true`/`false` here; don't delete content.
- `assets/js/gallery-data.js`: `window.MatArtGallery` (all pictures) and `window.MatArtFeatured`
  (home page "Selected works", **by position in the list**). Add new pictures **at the end** so the
  featured positions stay valid; then update `MatArtFeatured` if new pictures should be featured.
- `assets/img/gallery/` (1080×1080, watermarked) and `assets/img/thumbs/` (540×540), same file names.
- `assets/js/creators.js`: the studio creators. Each is `C.push({id, icon, name, info, params, presets,
  random, create(ctx, W, P) -> {step() -> progress 0..1}})`. The studio calls `step()` every frame until it
  returns 1; `P._fast` means "draw the final picture at once" (home cards, downloads).
  Big shape data lives in separate files loaded before creators.js: `circles-shapes.js` (Spinning circles,
  from the Fourier app) and `knot-shapes.js` (Celtic knots, from the Celtic app).
- Texts: every visible text has `data-en` / `data-de` (or a key in site.js). Always give both languages.

## Adding gallery pictures

1. Render square pictures from the generators: `tools/render_gallery.py` (needs the matart-lab repo next
   to this one, or `MATART_LAB=path`). Centre drawings with `tools/fit_center.py` if they sit off-centre.
2. `python3 tools/watermark.py raw/*.jpg` adds the watermark and writes gallery + thumbnail files.
3. Add entries at the end of `gallery-data.js` with `en` and `de` titles; switch the series on in config.js.
4. Look at every picture before adding it (cut-off tops, blank or repeated pictures happen).

## Testing (required before pushing)

- `python3 tools/check_page.py <page> out.png <seconds> [full] [scroll]` opens the page in headless Chrome
  (Playwright), prints console errors and saves a screenshot. Use `scroll` for the home page (sections fade
  in on scroll). Check: no console errors, and **look at the screenshot**.
- For a creator: check every preset draws (render them side by side), the animation mid-way, the finished
  picture, the download (full size with watermark), and the German version (press the DE button).
- After pushing, open the live page once (matartlab.com) to confirm it's published.

## Rules

- Push tested changes straight to `main`.
- **Impressum / privacy:** the owner's name and address are still placeholders, on purpose. He does not want
  his personal address published yet. Never fill them in or invent them.
- No cookies, trackers or external services. (A GoatCounter counter is planned; it needs the owner's code.)
- The online creators are a taster for the full apps in `salah85/matart-lab`; keep their shapes in sync
  with the apps when the apps change.
