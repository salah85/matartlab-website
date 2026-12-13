/* MatArt Lab – header, footer, language switch (EN / DE), lightbox, reveal on scroll */
(function () {
  "use strict";
  const INSTA = "https://www.instagram.com/matartlab/";

  const T = {
    en: {
      "nav.home": "Home", "nav.gallery": "Gallery", "nav.create": "Create", "nav.about": "About",
      "foot.made": "Mathematics and physics you can watch.",
      "foot.imprint": "Legal notice", "foot.privacy": "Privacy",
      "home.eyebrow": "Mathematical art",
      "home.title": "Mathematics you can <span class=\"glow\">watch</span>.",
      "home.lead": "Snowflakes that grow like real ice, light trapped between mirrors, pendulums drawing pictures, sand dancing on a vibrating plate – every image here comes from an equation.",
      "home.cta1": "Create your own", "home.cta2": "See the gallery",
      "home.note": "Live in the background: a harmonograph drawing itself.",
      "home.works.eyebrow": "Selected works", "home.works.title": "From equation to image",
      "home.works.text": "Each picture is a frame from a MatArt Lab animation, rendered by a simulation – no drawing by hand.",
      "home.works.all": "All pictures →",
      "home.create.eyebrow": "Studio", "home.create.title": "Make an image in your browser",
      "home.create.text": "Move the sliders, watch the picture draw itself, and download it as a PNG. Nothing to install, and nothing leaves your device.",
      "home.about.eyebrow": "The lab", "home.about.title": "Where maths meets art",
      "home.about.text": "MatArt Lab turns mathematics and physics into short films and pictures: chaos, fractals, waves, light and symmetry. Behind every video is a small simulation – the beauty is in the equations.",
      "home.about.more": "More about MatArt Lab",
      "stat.gen": "simulations", "stat.img": "pictures", "stat.tools": "online creators",
      "gal.eyebrow": "Gallery", "gal.title": "Pictures from the lab",
      "gal.text": "Frames from MatArt Lab animations. Click a picture to see it large; use the arrow keys to browse.",
      "gal.all": "All",
      "create.eyebrow": "Studio", "create.title": "Create",
      "create.text": "Choose a creator, change the numbers and watch the image appear. Download it when you like it.",
      "create.redraw": "Redraw", "create.random": "Surprise me", "create.download": "Download PNG",
      "create.sign": "Downloads carry a small MatArt Lab watermark.", "create.settings": "Settings", "create.presets": "Ideas",
      "create.drawing": "drawing …", "create.done": "done", "create.size": "Size",
      "about.eyebrow": "About", "about.title": "About MatArt Lab",
      "about.p1": "MatArt Lab is a channel about the beauty hidden in mathematics and physics. Every film starts with an equation or a law of nature – a pendulum, a vibrating plate, a ray of light, a growing crystal – and lets it draw.",
      "about.p2": "The animations are made with my own simulations: pendulum waves and the Galileo ring, double pendulums, harmonographs, Chladni figures, the Lorenz and Clifford attractors, the Barnsley fern, the superformula, spherical harmonics, spirographs, Celtic knotwork, light in mirror cavities, spiral tilings, twisted eggs and Christmas mathematics.",
      "about.h2": "Create your own", "about.p3": "In the studio you can make your own images with some of these ideas – directly in the browser.",
      "about.h3": "Follow", "about.p4": "New pictures and videos on Instagram:",
      "legal.todo": "To fill in by the site owner: German law (§ 5 DDG) requires a legal notice with your full name and postal address. Please replace the placeholders below before publishing.",
      "ins": "Follow on Instagram"
    },
    de: {
      "nav.home": "Start", "nav.gallery": "Galerie", "nav.create": "Erstellen", "nav.about": "Über",
      "foot.made": "Mathematik und Physik, die man sehen kann.",
      "foot.imprint": "Impressum", "foot.privacy": "Datenschutz",
      "home.eyebrow": "Mathematische Kunst",
      "home.title": "Mathematik, die man <span class=\"glow\">sehen</span> kann.",
      "home.lead": "Schneeflocken, die wie echtes Eis wachsen, Licht zwischen Spiegeln, Pendel, die Bilder zeichnen, Sand, der auf einer schwingenden Platte tanzt – jedes Bild hier entsteht aus einer Gleichung.",
      "home.cta1": "Selbst erstellen", "home.cta2": "Zur Galerie",
      "home.note": "Live im Hintergrund: ein Harmonograph zeichnet sich selbst.",
      "home.works.eyebrow": "Ausgewählte Werke", "home.works.title": "Von der Gleichung zum Bild",
      "home.works.text": "Jedes Bild ist ein Standbild aus einer MatArt-Lab-Animation, berechnet von einer Simulation – nichts ist von Hand gezeichnet.",
      "home.works.all": "Alle Bilder →",
      "home.create.eyebrow": "Studio", "home.create.title": "Erstelle ein Bild im Browser",
      "home.create.text": "Bewege die Regler, sieh zu, wie sich das Bild selbst zeichnet, und lade es als PNG herunter. Nichts zu installieren, und nichts verlässt dein Gerät.",
      "home.about.eyebrow": "Das Labor", "home.about.title": "Wo Mathematik auf Kunst trifft",
      "home.about.text": "MatArt Lab verwandelt Mathematik und Physik in kurze Filme und Bilder: Chaos, Fraktale, Wellen, Licht und Symmetrie. Hinter jedem Video steckt eine kleine Simulation – die Schönheit liegt in den Gleichungen.",
      "home.about.more": "Mehr über MatArt Lab",
      "stat.gen": "Simulationen", "stat.img": "Bilder", "stat.tools": "Online-Generatoren",
      "gal.eyebrow": "Galerie", "gal.title": "Bilder aus dem Labor",
      "gal.text": "Standbilder aus MatArt-Lab-Animationen. Klicke auf ein Bild für die große Ansicht; mit den Pfeiltasten blätterst du weiter.",
      "gal.all": "Alle",
      "create.eyebrow": "Studio", "create.title": "Erstellen",
      "create.text": "Wähle einen Generator, ändere die Zahlen und sieh zu, wie das Bild entsteht. Lade es herunter, wenn es dir gefällt.",
      "create.redraw": "Neu zeichnen", "create.random": "Überrasch mich", "create.download": "PNG herunterladen",
      "create.sign": "Downloads tragen ein kleines MatArt-Lab-Wasserzeichen.", "create.settings": "Einstellungen", "create.presets": "Ideen",
      "create.drawing": "zeichnet …", "create.done": "fertig", "create.size": "Größe",
      "about.eyebrow": "Über", "about.title": "Über MatArt Lab",
      "about.p1": "MatArt Lab ist ein Kanal über die Schönheit, die in Mathematik und Physik steckt. Jeder Film beginnt mit einer Gleichung oder einem Naturgesetz – einem Pendel, einer schwingenden Platte, einem Lichtstrahl, einem wachsenden Kristall – und lässt es zeichnen.",
      "about.p2": "Die Animationen entstehen mit eigenen Simulationen: Pendelwellen und der Galileo-Ring, Doppelpendel, Harmonographen, Chladni-Figuren, der Lorenz- und der Clifford-Attraktor, der Barnsley-Farn, die Superformel, Kugelflächenfunktionen, Spirographen, keltische Knoten, Licht in Spiegelhohlräumen, Spiralparkette, gedrehte Eier und Weihnachtsmathematik.",
      "about.h2": "Selbst erstellen", "about.p3": "Im Studio kannst du mit einigen dieser Ideen eigene Bilder erstellen – direkt im Browser.",
      "about.h3": "Folgen", "about.p4": "Neue Bilder und Videos auf Instagram:",
      "legal.todo": "Vom Seitenbetreiber auszufüllen: Nach § 5 DDG ist ein Impressum mit vollständigem Namen und Postanschrift Pflicht. Bitte ersetze die Platzhalter unten vor der Veröffentlichung.",
      "ins": "Auf Instagram folgen"
    }
  };

  function detectLang() {
    try { const s = localStorage.getItem("matart_lang"); if (s === "en" || s === "de") return s; } catch (e) {}
    if (/\.de$/i.test(location.hostname)) return "de";
    return (navigator.language || "en").toLowerCase().startsWith("de") ? "de" : "en";
  }
  const ML = window.MatArt = window.MatArt || {};
  ML.lang = detectLang();
  ML.t = (k) => (T[ML.lang] && T[ML.lang][k]) || T.en[k] || k;
  ML.visibleGallery = () => {
    const cfg = window.MatArtConfig || {}, ser = cfg.gallery || {}, hide = cfg.hidePictures || [];
    return (window.MatArtGallery || []).filter(g => ser[g.key] !== false && !hide.some(h => h && g.src.includes(h)));
  };
  ML.pick = (o) => (o && typeof o === "object") ? (o[ML.lang] || o.en) : o;

  function applyLang() {
    document.documentElement.lang = ML.lang;
    document.querySelectorAll("[data-i18n]").forEach(el => { el.innerHTML = ML.t(el.dataset.i18n); });
    document.querySelectorAll("[data-en]").forEach(el => { el.innerHTML = el.dataset[ML.lang] || el.dataset.en; });
    document.querySelectorAll(".lang button").forEach(b => b.classList.toggle("on", b.dataset.l === ML.lang));
    const tt = document.querySelector("title");
    if (tt && tt.dataset.en) tt.textContent = tt.dataset[ML.lang] || tt.dataset.en;
    document.dispatchEvent(new CustomEvent("langchange"));
  }
  ML.setLang = (l) => { ML.lang = l; try { localStorage.setItem("matart_lang", l); } catch (e) {} applyLang(); };

  const INSTA_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>';

  function chrome() {
    const page = document.body.dataset.page || "";
    const head = document.createElement("header");
    head.className = "site-head";
    head.innerHTML = `<div class="wrap">
      <a class="brand" href="index.html"><img src="assets/img/logo.png" alt=""><span>MatArt <b>Lab</b></span></a>
      <button class="burger" aria-label="Menu">☰</button>
      <nav class="nav">
        <a href="index.html" data-i18n="nav.home" class="${page === "home" ? "active" : ""}"></a>
        <a href="gallery.html" data-i18n="nav.gallery" class="${page === "gallery" ? "active" : ""}"></a>
        <a href="create.html" data-i18n="nav.create" class="${page === "create" ? "active" : ""}"></a>
        <a href="about.html" data-i18n="nav.about" class="${page === "about" ? "active" : ""}"></a>
        <a href="${INSTA}" target="_blank" rel="noopener" class="insta" aria-label="Instagram">${INSTA_SVG}</a>
        <div class="lang"><button data-l="en">EN</button><button data-l="de">DE</button></div>
      </nav></div>`;
    document.body.prepend(head);
    head.querySelector(".burger").onclick = () => head.querySelector(".nav").classList.toggle("open");
    head.querySelectorAll(".lang button").forEach(b => b.onclick = () => ML.setLang(b.dataset.l));
    const foot = document.createElement("footer");
    foot.className = "site-foot";
    foot.innerHTML = `<div class="wrap">
      <div><b style="color:#fff">MatArt Lab</b> · <span data-i18n="foot.made"></span><br>© ${new Date().getFullYear()} MatArt Lab</div>
      <nav><a href="${INSTA}" target="_blank" rel="noopener" class="insta">${INSTA_SVG}<span>Instagram</span></a>
      <a href="impressum.html" data-i18n="foot.imprint"></a><a href="privacy.html" data-i18n="foot.privacy"></a></nav></div>`;
    document.body.append(foot);
  }

  // ---- lightbox ----
  ML.lightbox = function (items) {
    let box = document.querySelector(".lightbox"), idx = 0;
    if (!box) {
      box = document.createElement("div");
      box.className = "lightbox";
      box.innerHTML = '<button class="x" aria-label="Close">✕</button><button class="prev" aria-label="Previous">‹</button><img alt=""><button class="next" aria-label="Next">›</button><div class="cap"></div>';
      document.body.append(box);
    }
    const img = box.querySelector("img"), cap = box.querySelector(".cap");
    function show(i) {
      idx = (i + items.length) % items.length;
      img.src = items[idx].src;
      cap.textContent = ML.pick(items[idx].title) + "  ·  " + ML.pick(items[idx].series);
    }
    box.querySelector(".x").onclick = () => box.classList.remove("open");
    box.querySelector(".prev").onclick = () => show(idx - 1);
    box.querySelector(".next").onclick = () => show(idx + 1);
    box.onclick = (e) => { if (e.target === box) box.classList.remove("open"); };
    document.onkeydown = (e) => {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") box.classList.remove("open");
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    };
    return { open(i) { show(i); box.classList.add("open"); }, set(list) { items = list; } };
  };

  function reveal() {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
    const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
    els.forEach(e => io.observe(e));
  }

  document.addEventListener("DOMContentLoaded", () => { chrome(); applyLang(); reveal(); });
})();
