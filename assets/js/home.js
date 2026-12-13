/* MatArt Lab – home page: a harmonograph draws itself behind the title, new figure every ~20 s */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const cv = document.getElementById("hero-canvas");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const H = window.MatArtCreators.list.find(c => c.id === "harmonograph");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, Hh = 0, dpr = 1, pts = null, i = 0, P = null, cx = 0, cy = 0, sc = 1, fade = 0, hold = 0;
    const N = 22000;
    const looks = [
      { ratio: "2:3", detune: 0.005, phase: 90, phase2: 30, damp: 0.0045, rotary: 0, pal: "ocean" },
      { ratio: "3:4", detune: -0.004, phase: 60, phase2: 120, damp: 0.004, rotary: 0.25, pal: "neon" },
      { ratio: "1:2", detune: 0.004, phase: 45, phase2: 0, damp: 0.0035, rotary: 0, pal: "sunset" },
      { ratio: "1:1", detune: 0.01, phase: 90, phase2: 0, damp: 0.006, rotary: 0.6, pal: "ice" },
      { ratio: "3:5", detune: 0.002, phase: 0, phase2: 70, damp: 0.003, rotary: 0, pal: "gold" },
    ];
    let li = Math.floor(Math.random() * looks.length);
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; Hh = cv.clientHeight;
      cv.width = W * dpr; cv.height = Hh * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const narrow = W < 760;
      cx = narrow ? W * 0.5 : W * 0.68; cy = narrow ? Hh * 0.36 : Hh * 0.5;
      sc = Math.min(narrow ? W * 0.44 : W * 0.3, Hh * 0.42);
      start();
    }
    function start() {
      P = Object.assign({}, looks[li % looks.length]); li++;
      const r = H.path(P, N);
      pts = r.pts; for (let k = 0; k < N * 2; k++) pts[k] /= r.mx;
      i = 0; hold = 0; fade = 0;
      ctx.clearRect(0, 0, W, Hh);
    }
    function frame() {
      const per = reduce ? N : 90;
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1.1; ctx.lineCap = "round";
      for (let s = 0; s < per && i < N - 1; s++, i++) {
        const c = window.MatArtCreators.pal(P.pal, 1 - i / N * 0.85);
        ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},0.55)`;
        ctx.beginPath();
        ctx.moveTo(cx + pts[i * 2] * sc, cy + pts[i * 2 + 1] * sc);
        ctx.lineTo(cx + pts[i * 2 + 2] * sc, cy + pts[i * 2 + 3] * sc);
        ctx.stroke();
      }
      if (i >= N - 1 && !reduce) {
        if (++hold > 240) {                        // fade out, then the next figure
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = "rgba(0,0,0,0.06)"; ctx.fillRect(0, 0, W, Hh);
          if (++fade > 70) start();
        }
      }
      if (!reduce || i < N - 1) requestAnimationFrame(frame);
    }
    window.addEventListener("resize", () => { clearTimeout(size._t); size._t = setTimeout(size, 200); });
    size(); requestAnimationFrame(frame);
  });
})();
