# matartlab.com

The MatArt Lab website: gallery, online image creators (studio) and about page, in English and German.
Plain HTML, CSS and JavaScript – no build step, no external services, no cookies.

## Pages
- `index.html` – home (live harmonograph, selected works, studio cards)
- `gallery.html` – all pictures (data in `assets/js/gallery-data.js`, images in `assets/img/gallery` + `thumbs`)
- `create.html` – the studio: 10 creators in `assets/js/creators.js` (shapes for Spinning circles in `circles-shapes.js`, knots in `knot-shapes.js`, both taken from the MatArt Lab apps)
- `about.html`, `impressum.html`, `privacy.html`, `404.html`

## Show or hide things
Open `assets/js/config.js` and switch creators, gallery series or single pictures between `true` and `false`.

## Add pictures
1. Put a 1080×1080 JPEG into `assets/img/gallery/` and a 540×540 copy with the same name into `assets/img/thumbs/`.
2. Add an entry to `assets/js/gallery-data.js`.

## Hosting (GitHub Pages)
Settings → Pages → *Deploy from a branch* → `main` / root. Custom domain: `matartlab.com` (the `CNAME` file sets it).
Porkbun DNS for matartlab.com: Quick DNS Config → GitHub (A records for the root domain, CNAME `www` → `salah85.github.io`).
matartlab.de: Porkbun URL forwarding → `https://matartlab.com`.

Fonts: Inter and Poppins (SIL Open Font License), served from this site.
