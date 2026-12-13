/* MatArt Lab – gallery page: filter by series, masonry grid, lightbox */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const ML = window.MatArt, G = window.MatArtGallery || [];
    const chips = document.getElementById("chips"), grid = document.getElementById("masonry");
    let filter = "all", shown = G;
    const lb = ML.lightbox(G);
    function series() {
      const seen = new Map();
      G.forEach(g => { if (!seen.has(g.key)) seen.set(g.key, g.series); });
      return [...seen.entries()];
    }
    function build() {
      chips.innerHTML = "";
      const mk = (key, label) => {
        const b = document.createElement("button");
        b.className = "chip" + (filter === key ? " on" : "");
        b.textContent = label;
        b.onclick = () => { filter = key; build(); };
        chips.append(b);
      };
      mk("all", ML.t("gal.all"));
      series().forEach(([k, s]) => mk(k, ML.pick(s)));
      shown = filter === "all" ? G : G.filter(g => g.key === filter);
      lb.set(shown);
      grid.innerHTML = "";
      shown.forEach((g, i) => {
        const f = document.createElement("figure");
        f.innerHTML = `<img src="${g.thumb}" alt="${ML.pick(g.title)}" loading="lazy" width="${g.w}" height="${g.h}">
          <figcaption><b>${ML.pick(g.title)}</b><span>${ML.pick(g.series)}</span></figcaption>`;
        f.onclick = () => lb.open(i);
        grid.append(f);
      });
    }
    document.addEventListener("langchange", build);
    build();
  });
})();
