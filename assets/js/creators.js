/* MatArt Lab – the online image creators. Every creator draws step by step into a square canvas:
   create(ctx, W, P) returns { step(ms) -> progress 0..1 }.  No network, no libraries. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;

  // ---------- colours ----------
  const PALETTES = {
    neon:    { en: "Neon", de: "Neon", s: ["#2b5cff", "#46e6ff", "#b46cff", "#ff4fd8"] },
    ice:     { en: "Ice", de: "Eis", s: ["#1d3fbf", "#59b8ff", "#cdeeff", "#ffffff"] },
    fire:    { en: "Fire", de: "Feuer", s: ["#3a0200", "#d12c00", "#ff9a1f", "#fff2a8"] },
    gold:    { en: "Gold", de: "Gold", s: ["#5a3200", "#c98a20", "#ffd46e", "#fff6d8"] },
    rainbow: { en: "Rainbow", de: "Regenbogen", s: ["#ff3b3b", "#ffb13b", "#f7f34a", "#3bff7a", "#3bc4ff", "#8a5bff", "#ff3bd5"] },
    sunset:  { en: "Sunset", de: "Sonnenuntergang", s: ["#2d0b59", "#b5179e", "#ff5e5b", "#ffc15e"] },
    ocean:   { en: "Ocean", de: "Ozean", s: ["#001a33", "#00618a", "#00c2c7", "#bffcf1"] },
    xmas:    { en: "Christmas", de: "Weihnachten", s: ["#b3001b", "#ff4f4f", "#ffd46e", "#2fbf71"] },
    mono:    { en: "White", de: "Weiß", s: ["#9fb0c8", "#ffffff"] },
  };
  const hex = (h) => { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join("");
    const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const _palCache = {};
  function palLUT(name) {
    if (_palCache[name]) return _palCache[name];
    const st = (PALETTES[name] || PALETTES.neon).s.map(hex), L = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
      const x = i / 255 * (st.length - 1), k = Math.min(st.length - 2, Math.floor(x)), f = x - k;
      for (let c = 0; c < 3; c++) L[i * 3 + c] = Math.round(st[k][c] + (st[k + 1][c] - st[k][c]) * f);
    }
    return (_palCache[name] = L);
  }
  function pal(name, t) {
    const L = palLUT(name), i = Math.max(0, Math.min(255, Math.round(t * 255))) * 3;
    return [L[i], L[i + 1], L[i + 2]];
  }
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const palOpts = () => Object.keys(PALETTES).map(k => ({ v: k, l: PALETTES[k] }));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rint = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const gcd = (a, b) => { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) [a, b] = [b, a % b]; return a || 1; };
  const clear = (ctx, W, bg) => { ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, W); ctx.restore(); };
  const timed = (ms, fn) => { const t0 = performance.now(); let n = 0; while (performance.now() - t0 < ms) { if (fn(n++) === false) return false; } return true; };

  // a path drawn bit by bit, coloured along its length
  function strokeProgress(ctx, pts, W, P, state, ms, colourAt) {
    const n = pts.length / 2;
    const lw = P.width * W / 1080;
    ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.globalCompositeOperation = P.glow ? "lighter" : "source-over";
    const chunk = 24, cap = state.fast ? 1e9 : Math.ceil(n / 150);   // about 2.5 s to draw, so you can watch it
    const start = state.i;
    timed(ms, () => {
      if (state.i >= n - 1 || state.i - start >= cap) return false;
      const j = Math.min(n - 1, state.i + chunk);
      ctx.beginPath();
      ctx.moveTo(pts[state.i * 2], pts[state.i * 2 + 1]);
      for (let k = state.i + 1; k <= j; k++) ctx.lineTo(pts[k * 2], pts[k * 2 + 1]);
      const c = colourAt((state.i + j) / 2 / n);
      ctx.strokeStyle = rgb(c, P.glow ? 0.55 : (P.alpha || 0.9));
      ctx.stroke();
      state.i = j;
    });
    return Math.min(1, state.i / (n - 1));
  }

  const C = [];

  // ================= 1. Spirograph =================
  C.push({
    id: "spirograph", icon: "✺",
    name: { en: "Spirograph", de: "Spirograph" },
    info: { en: "A wheel rolls inside (or outside) a ring; a pen in the wheel draws. The pattern closes after ring ÷ gcd(ring, wheel) laps.",
            de: "Ein Rad rollt in (oder um) einen Ring; ein Stift im Rad zeichnet. Das Muster schließt sich nach Ring ÷ ggT(Ring, Rad) Runden." },
    params: [
      { id: "ring", type: "range", min: 40, max: 160, step: 1, v: 96, l: { en: "Ring teeth", de: "Zähne des Rings" } },
      { id: "wheel", type: "range", min: 8, max: 150, step: 1, v: 35, l: { en: "Wheel teeth", de: "Zähne des Rads" } },
      { id: "pen", type: "range", min: 0.05, max: 1.6, step: 0.01, v: 0.82, l: { en: "Pen position", de: "Stiftposition" } },
      { id: "mode", type: "select", v: "in", l: { en: "Wheel rolls", de: "Rad rollt" },
        o: [{ v: "in", l: { en: "inside the ring", de: "im Ring" } }, { v: "out", l: { en: "outside the ring", de: "um den Ring" } }] },
      { id: "copies", type: "range", min: 1, max: 12, step: 1, v: 1, l: { en: "Copies (turned)", de: "Kopien (gedreht)" } },
      { id: "width", type: "range", min: 0.4, max: 6, step: 0.1, v: 1.6, l: { en: "Line width", de: "Linienbreite" } },
      { id: "pal", type: "select", v: "neon", l: { en: "Colours", de: "Farben" }, o: palOpts() },
      { id: "bg", type: "color", v: "#05070d", l: { en: "Background", de: "Hintergrund" } },
      { id: "glow", type: "check", v: true, l: { en: "Glowing lines", de: "Leuchtende Linien" } },
    ],
    presets: [
      { n: { en: "Rose", de: "Rose" }, v: { ring: 96, wheel: 36, pen: 0.9, mode: "in", copies: 1, pal: "sunset" } },
      { n: { en: "Lace", de: "Spitze" }, v: { ring: 105, wheel: 63, pen: 1.1, mode: "in", copies: 3, pal: "ice", width: 1 } },
      { n: { en: "Star", de: "Stern" }, v: { ring: 100, wheel: 40, pen: 1.3, mode: "in", copies: 1, pal: "gold" } },
      { n: { en: "Corona", de: "Korona" }, v: { ring: 60, wheel: 23, pen: 0.7, mode: "out", copies: 1, pal: "fire" } },
      { n: { en: "Mandala", de: "Mandala" }, v: { ring: 144, wheel: 54, pen: 0.95, mode: "in", copies: 6, pal: "rainbow", width: 0.8 } },
    ],
    random: () => ({ ring: rint(60, 150), wheel: rint(12, 110), pen: +rnd(0.3, 1.4).toFixed(2), mode: Math.random() < 0.75 ? "in" : "out",
                     copies: pick([1, 1, 1, 2, 3, 4, 6]), pal: pick(Object.keys(PALETTES)) }),
    create(ctx, W, P) {
      clear(ctx, W, P.bg);
      const R = P.ring, r = Math.min(P.wheel, P.mode === "in" ? P.ring - 1 : 999), d = P.pen * r;
      const laps = r / gcd(R, r), T = TAU * laps;
      const N = Math.min(90000, Math.max(2000, Math.round(laps * 900)));
      const k = P.mode === "in" ? (R - r) : (R + r);
      const maxr = Math.abs(k) + d;
      const sc = 0.46 * W / maxr, cx = W / 2;
      const copies = P.copies | 0, all = [];
      for (let c = 0; c < copies; c++) {
        const rot = c * TAU / (R / gcd(R, r)) / copies;      // between the petals of the first copy
        const pts = new Float32Array(N * 2);
        for (let i = 0; i < N; i++) {
          const t = T * i / (N - 1);
          let x, y;
          if (P.mode === "in") { x = k * Math.cos(t) + d * Math.cos(k / r * t); y = k * Math.sin(t) - d * Math.sin(k / r * t); }
          else { x = k * Math.cos(t) - d * Math.cos(k / r * t); y = k * Math.sin(t) - d * Math.sin(k / r * t); }
          const xr = x * Math.cos(rot) - y * Math.sin(rot), yr = x * Math.sin(rot) + y * Math.cos(rot);
          pts[i * 2] = cx + xr * sc; pts[i * 2 + 1] = cx + yr * sc;
        }
        all.push(pts);
      }
      const st = { c: 0, i: 0, fast: !!P._fast };
      return {
        step(ms) {
          if (st.c >= copies) return 1;
          const pr = strokeProgress(ctx, all[st.c], W, P, st, ms, (f) => pal(P.pal, (f + st.c / copies * 0.35) % 1));
          if (pr >= 1) { st.c++; st.i = 0; }
          return Math.min(1, (st.c + (st.c < copies ? pr : 0)) / copies);
        }
      };
    }
  });

  // ================= 2. Harmonograph =================
  const RATIOS = ["1:1", "1:2", "2:3", "3:4", "3:5", "4:5", "5:6", "2:5", "3:7"];
  C.push({
    id: "harmonograph", icon: "∿",
    name: { en: "Harmonograph", de: "Harmonograph" },
    info: { en: "Two swinging pendulums push a pen: left–right and front–back. Friction makes the swings smaller, so the line spirals inwards. Simple frequency ratios give the clearest figures.",
            de: "Zwei schwingende Pendel bewegen einen Stift: links–rechts und vor–zurück. Die Reibung macht die Schwünge kleiner, die Linie läuft spiralförmig nach innen. Einfache Frequenzverhältnisse ergeben die klarsten Figuren." },
    params: [
      { id: "ratio", type: "select", v: "2:3", l: { en: "Frequency ratio", de: "Frequenzverhältnis" }, o: RATIOS.map(r => ({ v: r, l: r })) },
      { id: "detune", type: "range", min: -0.03, max: 0.03, step: 0.0005, v: 0.006, l: { en: "Detune", de: "Verstimmung" } },
      { id: "phase", type: "range", min: 0, max: 360, step: 1, v: 90, l: { en: "Phase (°)", de: "Phase (°)" } },
      { id: "phase2", type: "range", min: 0, max: 360, step: 1, v: 30, l: { en: "2nd phase (°)", de: "2. Phase (°)" } },
      { id: "damp", type: "range", min: 0.0005, max: 0.02, step: 0.0005, v: 0.004, l: { en: "Friction", de: "Reibung" } },
      { id: "rotary", type: "range", min: 0, max: 1, step: 0.01, v: 0.0, l: { en: "Rotary pendulum", de: "Drehpendel" } },
      { id: "width", type: "range", min: 0.3, max: 4, step: 0.1, v: 0.9, l: { en: "Line width", de: "Linienbreite" } },
      { id: "pal", type: "select", v: "ocean", l: { en: "Colours", de: "Farben" }, o: palOpts() },
      { id: "bg", type: "color", v: "#05070d", l: { en: "Background", de: "Hintergrund" } },
      { id: "glow", type: "check", v: true, l: { en: "Glowing lines", de: "Leuchtende Linien" } },
    ],
    presets: [
      { n: { en: "Shell", de: "Muschel" }, v: { ratio: "2:3", detune: 0.006, phase: 90, phase2: 30, damp: 0.004, rotary: 0, pal: "ocean" } },
      { n: { en: "Butterfly", de: "Schmetterling" }, v: { ratio: "1:2", detune: 0.004, phase: 45, phase2: 0, damp: 0.003, rotary: 0, pal: "sunset" } },
      { n: { en: "Spiral", de: "Spirale" }, v: { ratio: "1:1", detune: 0.01, phase: 90, phase2: 0, damp: 0.006, rotary: 0.6, pal: "neon" } },
      { n: { en: "Knot", de: "Knoten" }, v: { ratio: "3:4", detune: -0.004, phase: 60, phase2: 120, damp: 0.0035, rotary: 0.2, pal: "gold" } },
      { n: { en: "Lily", de: "Lilie" }, v: { ratio: "3:5", detune: 0.002, phase: 0, phase2: 70, damp: 0.0025, rotary: 0, pal: "ice", width: 0.6 } },
    ],
    random: () => ({ ratio: pick(RATIOS), detune: +rnd(-0.015, 0.015).toFixed(4), phase: rint(0, 360), phase2: rint(0, 360),
                     damp: +rnd(0.0015, 0.008).toFixed(4), rotary: Math.random() < 0.4 ? +rnd(0, 0.8).toFixed(2) : 0,
                     pal: pick(Object.keys(PALETTES)) }),
    path(P, N) {
      const [a, b] = P.ratio.split(":").map(Number);
      const f1 = a, f2 = b * (1 + P.detune), p1 = P.phase * Math.PI / 180, p2 = P.phase2 * Math.PI / 180;
      const Tend = Math.min(4.6 / P.damp, 2500), pts = new Float32Array(N * 2);
      let mx = 0;
      for (let i = 0; i < N; i++) {
        const t = Tend * i / (N - 1), e = Math.exp(-P.damp * t), w = t;
        let x = e * (Math.sin(f1 * w + p1) + 0.5 * Math.sin(f2 * w + p2));
        let y = e * (Math.sin(f2 * w) + 0.5 * Math.sin(f1 * w + p1 * 0.5 + p2));
        if (P.rotary > 0) { const e2 = Math.exp(-P.damp * 1.3 * t); x += P.rotary * e2 * Math.cos(w * 1.003); y += P.rotary * e2 * Math.sin(w * 1.003); }
        pts[i * 2] = x; pts[i * 2 + 1] = y; mx = Math.max(mx, Math.abs(x), Math.abs(y));
      }
      return { pts, mx };
    },
    create(ctx, W, P) {
      clear(ctx, W, P.bg);
      const N = 80000, { pts, mx } = this.path(P, N), sc = 0.45 * W / mx;
      for (let i = 0; i < N * 2; i++) pts[i] = W / 2 + pts[i] * sc;
      const st = { i: 0, fast: !!P._fast };
      return { step: (ms) => strokeProgress(ctx, pts, W, Object.assign({ alpha: 0.75 }, P), st, ms, (f) => pal(P.pal, 1 - f * 0.85)) };
    }
  });

  // ================= 3. Chladni figures =================
  function besselJ(n, x) {           // integral form, accurate enough for pictures
    let s = 0; const M = 48;
    for (let k = 0; k < M; k++) { const t = (k + 0.5) * Math.PI / M; s += Math.cos(n * t - x * Math.sin(t)); }
    return s / M;
  }
  function besselZero(n, m) {         // m-th positive zero of J_n
    let x = 0.5, prev = besselJ(n, x), found = 0;
    while (x < 200) {
      const nx = x + 0.05, v = besselJ(n, nx);
      if ((prev <= 0 && v > 0) || (prev >= 0 && v < 0)) {
        let lo = x, hi = nx;
        for (let it = 0; it < 30; it++) { const md = (lo + hi) / 2; (besselJ(n, lo) * besselJ(n, md) <= 0) ? hi = md : lo = md; }
        if (++found === m) return (lo + hi) / 2;
      }
      x = nx; prev = v;
    }
    return 10;
  }
  C.push({
    id: "chladni", icon: "◈",
    name: { en: "Chladni figures", de: "Chladni-Figuren" },
    info: { en: "Sand on a vibrating plate. Where the plate shakes, the grains jump; where it stays still – on the nodal lines – they come to rest and draw the figure.",
            de: "Sand auf einer schwingenden Platte. Wo die Platte bebt, springen die Körner; wo sie still steht – auf den Knotenlinien – bleiben sie liegen und zeichnen die Figur." },
    params: [
      { id: "shape", type: "select", v: "square", l: { en: "Plate", de: "Platte" },
        o: [{ v: "square", l: { en: "square", de: "quadratisch" } }, { v: "circle", l: { en: "round", de: "rund" } }] },
      { id: "n", type: "range", min: 1, max: 14, step: 1, v: 3, l: { en: "Mode n", de: "Mode n" } },
      { id: "m", type: "range", min: 1, max: 14, step: 1, v: 7, l: { en: "Mode m", de: "Mode m" } },
      { id: "sign", type: "select", v: "-", l: { en: "Square plate: mix", de: "Quadrat: Mischung" },
        o: [{ v: "-", l: { en: "difference (classic)", de: "Differenz (klassisch)" } }, { v: "+", l: { en: "sum", de: "Summe" } }] },
      { id: "grains", type: "range", min: 10000, max: 120000, step: 1000, v: 60000, l: { en: "Sand grains", de: "Sandkörner" } },
      { id: "look", type: "select", v: "glow", l: { en: "Look", de: "Aussehen" },
        o: [{ v: "glow", l: { en: "glowing sand", de: "leuchtender Sand" } }, { v: "sand", l: { en: "sand on metal", de: "Sand auf Metall" } }] },
      { id: "pal", type: "select", v: "ice", l: { en: "Colours (glowing)", de: "Farben (leuchtend)" }, o: palOpts() },
      { id: "bg", type: "color", v: "#05070d", l: { en: "Background", de: "Hintergrund" } },
    ],
    presets: [
      { n: { en: "Classic 3·7", de: "Klassisch 3·7" }, v: { shape: "square", n: 3, m: 7, sign: "-", look: "glow", pal: "ice" } },
      { n: { en: "Lattice", de: "Gitter" }, v: { shape: "square", n: 5, m: 9, sign: "+", look: "glow", pal: "neon" } },
      { n: { en: "Brass plate", de: "Messingplatte" }, v: { shape: "square", n: 4, m: 11, sign: "-", look: "sand" } },
      { n: { en: "Round 6·3", de: "Rund 6·3" }, v: { shape: "circle", n: 6, m: 3, look: "glow", pal: "gold" } },
      { n: { en: "Round 3·5", de: "Rund 3·5" }, v: { shape: "circle", n: 3, m: 5, look: "glow", pal: "sunset" } },
    ],
    random: () => { const n = rint(1, 10); let m = rint(1, 12); if (m === n) m++; return { shape: Math.random() < 0.7 ? "square" : "circle", n, m,
                     sign: pick(["-", "+"]), pal: pick(Object.keys(PALETTES)) }; },
    create(ctx, W, P) {
      const G = 320, A = new Float32Array(G * G);
      const circ = P.shape === "circle";
      let mx = 1e-9;
      if (circ) {
        const k = besselZero(P.n | 0, Math.max(1, P.m | 0));
        const nn = P.n | 0, cache = new Float32Array(G);  // J_n(k r) along the radius
        for (let i = 0; i < G; i++) cache[i] = besselJ(nn, k * i / (G - 1));
        for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
          const x = (i / (G - 1)) * 2 - 1, y = (j / (G - 1)) * 2 - 1, r = Math.hypot(x, y);
          const v = r > 1 ? 0 : cache[Math.min(G - 1, Math.round(r * (G - 1)))] * Math.cos(nn * Math.atan2(y, x));
          A[j * G + i] = Math.abs(v); mx = Math.max(mx, Math.abs(v));
        }
      } else {
        const n = P.n, m = P.m, sg = P.sign === "+" ? 1 : -1;
        for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
          const x = i / (G - 1), y = j / (G - 1);
          const v = Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) + sg * Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
          A[j * G + i] = Math.abs(v); mx = Math.max(mx, Math.abs(v));
        }
      }
      for (let i = 0; i < A.length; i++) A[i] /= mx;
      const N = P.grains | 0, X = new Float32Array(N), Y = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        do { X[i] = Math.random() * 2 - 1; Y[i] = Math.random() * 2 - 1; } while (circ && X[i] * X[i] + Y[i] * Y[i] > 0.98);
      }
      const img = ctx.createImageData(W, W), buf = new Uint32Array(img.data.buffer);
      const bg = hex(P.bg), sand = P.look === "sand";
      const plate = sand ? [70, 64, 52] : bg;
      const half = 0.47 * W, cx = W / 2;
      let it = 0; const ITER = 170;
      const LUT = palLUT(P.pal);
      function draw() {
        // plate + grains (additive)
        const acc = new Float32Array(W * W), big = W >= 900;
        for (let i = 0; i < N; i++) {
          const px = Math.round(cx + X[i] * half), py = Math.round(cx + Y[i] * half);
          if (px >= 0 && py >= 0 && px < W - 1 && py < W - 1) {
            const q = py * W + px; acc[q] += 1;
            if (big) { acc[q + 1] += 0.6; acc[q + W] += 0.6; acc[q + W + 1] += 0.4; }
          }
        }
        for (let p = 0, y = 0; y < W; y++) for (let x = 0; x < W; x++, p++) {
          const dx = (x - cx) / half, dy = (y - cx) / half;
          const inside = circ ? dx * dx + dy * dy <= 1 : Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
          let r = bg[0], g = bg[1], b = bg[2];
          if (inside) {
            r = plate[0]; g = plate[1]; b = plate[2];
            if (sand) { const sh = 1 - 0.18 * (dx * 0.6 + dy * 0.8); r *= sh; g *= sh; b *= sh; }
            else { r = r * 0.6 + 6; g = g * 0.6 + 9; b = b * 0.6 + 16; }
          }
          const a = acc[p];
          if (a > 0) {
            const k = Math.min(1, a * 0.55);
            if (sand) { r += (238 - r) * k; g += (222 - g) * k; b += (180 - b) * k; }
            else { const li = Math.min(255, Math.round(80 + a * 60)) * 3; r = Math.min(255, r + LUT[li] * k * 1.2); g = Math.min(255, g + LUT[li + 1] * k * 1.2); b = Math.min(255, b + LUT[li + 2] * k * 1.2); }
          }
          buf[p] = (255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r);
        }
        ctx.putImageData(img, 0, 0);
      }
      function amp(x, y) {
        const i = Math.max(0, Math.min(G - 1, Math.round((x + 1) / 2 * (G - 1))));
        const j = Math.max(0, Math.min(G - 1, Math.round((y + 1) / 2 * (G - 1))));
        return A[j * G + i];
      }
      return {
        step(ms) {
          if (it >= ITER) return 1;
          const t0 = performance.now();
          while (it < ITER && performance.now() - t0 < ms) {
            const s0 = 0.05 * (1 - 0.6 * it / ITER);
            for (let i = 0; i < N; i++) {
              const a = amp(X[i], Y[i]), st = s0 * a + 0.0012, ang = Math.random() * TAU;
              let x = X[i] + st * Math.cos(ang), y = Y[i] + st * Math.sin(ang);
              if (circ) { const r2 = x * x + y * y; if (r2 > 0.995) { const r = Math.sqrt(r2); x *= 0.99 / r; y *= 0.99 / r; } }
              else { x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y)); }
              X[i] = x; Y[i] = y;
            }
            it++;
          }
          draw();
          return it / ITER;
        }
      };
    }
  });

  // ================= 4. Growing snowflake =================
  const FLAKES = {
    "Stellar dendrite": [[1, 1.0, 0.40, 0.0001]], "Fern": [[1, 1.0, 0.35, 0.0005]],
    "Plate with fern arms": [[0.28, 1.0, 0.95, 0.002], [1, 1.0, 0.40, 0.0001]], "Hexagonal plate": [[1, 1.0, 0.95, 0.002]],
    "Sectored plate": [[1, 2.5, 0.6, 0.001]], "Star with plate tips": [[0.6, 1.0, 0.40, 0.0001], [1, 1.0, 0.95, 0.002]],
    "Broad branches": [[1, 1.0, 0.45, 0.005]], "Needle star": [[1, 2.5, 0.8, 0.001]],
    "Three-stage crystal": [[0.2, 1.0, 0.95, 0.002], [0.65, 1.0, 0.40, 0.0001], [1, 1.0, 0.8, 0.002]],
    "Lace": [[1, 2.5, 0.45, 0.001]],
  };
  const FLAKE_DE = { "Stellar dendrite": "Sterndendrit", "Fern": "Farn", "Plate with fern arms": "Plättchen mit Farnarmen",
    "Hexagonal plate": "Sechseckplättchen", "Sectored plate": "Sektorplättchen", "Star with plate tips": "Stern mit Plättchenspitzen",
    "Broad branches": "Breite Äste", "Needle star": "Nadelstern", "Three-stage crystal": "Dreistufiger Kristall", "Lace": "Spitze" };
  C.push({
    id: "snowflake", icon: "❄",
    name: { en: "Growing snowflake", de: "Wachsende Schneeflocke" },
    info: { en: "Reiter's crystal model: water vapour drifts to the ice and freezes on it. Arms, side branches and plates appear by themselves – always six-fold. Little vapour makes feathery arms, much vapour makes plates.",
            de: "Reiters Kristallmodell: Wasserdampf wandert zum Eis und friert daran fest. Arme, Seitenäste und Plättchen entstehen von selbst – immer sechszählig. Wenig Dampf ergibt fedrige Arme, viel Dampf Plättchen." },
    params: [
      { id: "type", type: "select", v: "Plate with fern arms", l: { en: "Snowflake type", de: "Schneeflockentyp" },
        o: Object.keys(FLAKES).map(k => ({ v: k, l: { en: k, de: FLAKE_DE[k] } })).concat([{ v: "own", l: { en: "My own (beta, gamma)", de: "Eigene (Beta, Gamma)" } }]) },
      { id: "beta", type: "range", min: 0.3, max: 0.95, step: 0.01, v: 0.4, l: { en: "Own: vapour (beta)", de: "Eigene: Dampf (Beta)" } },
      { id: "gamma", type: "range", min: -4, max: -1.7, step: 0.05, v: -3.5, l: { en: "Own: freezing (log γ)", de: "Eigene: Gefrieren (log γ)" } },
      { id: "res", type: "range", min: 50, max: 140, step: 1, v: 95, l: { en: "Detail", de: "Detail" } },
      { id: "pal", type: "select", v: "ice", l: { en: "Colours", de: "Farben" }, o: palOpts() },
      { id: "bg", type: "color", v: "#060a18", l: { en: "Background", de: "Hintergrund" } },
    ],
    presets: Object.keys(FLAKES).slice(0, 6).map(k => ({ n: { en: k, de: FLAKE_DE[k] }, v: { type: k } })),
    random: () => ({ type: pick(Object.keys(FLAKES)), pal: pick(["ice", "ice", "gold", "neon", "mono", "sunset"]) }),
    create(ctx, W, P) {
      const R = P.res | 0, N = 2 * R + 3, c = (N - 1) / 2;
      const phases = P.type === "own" ? [[1, 1.0, P.beta, Math.pow(10, P.gamma)]] : FLAKES[P.type] || FLAKES["Stellar dendrite"];
      let [, alpha, beta, gamma] = phases[0];
      let s = new Float32Array(N * N).fill(beta), sn = new Float32Array(N * N);
      const F = new Int32Array(N * N).fill(-1), dist = new Int16Array(N * N);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = i - c, r = j - c; dist[i * N + j] = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); }
      s[c * N + c] = 1; F[c * N + c] = 0;
      let rad = 1, ph = 0, step = 0, done = false;
      const rec = new Uint8Array(N * N), margin = 30;
      // pixel -> cell map (hexagonal grid; arms point left / right)
      const map = new Int32Array(W * W).fill(-1), size = 0.47 * W, sc = size / (Math.sqrt(3) * R);
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const dx = (x - W / 2), dy = (y - W / 2);
        const rr = dy / (1.5 * sc), qq = dx / (sc * Math.sqrt(3)) - rr / 2;
        let rq = Math.round(qq), rr2 = Math.round(rr), rs = Math.round(-qq - rr);
        const dq = Math.abs(rq - qq), dr = Math.abs(rr2 - rr), ds = Math.abs(rs - (-qq - rr));
        if (dq > dr && dq > ds) rq = -rr2 - rs; else if (dr > ds) rr2 = -rq - rs;
        const i = rq + c, j = rr2 + c;
        if (i >= 0 && j >= 0 && i < N && j < N) map[y * W + x] = i * N + j;
      }
      const img = ctx.createImageData(W, W), buf = new Uint32Array(img.data.buffer), bg = hex(P.bg), LUT = palLUT(P.pal);
      const bgv = (255 << 24) | (bg[2] << 16) | (bg[1] << 8) | bg[0];
      function draw(final) {
        const cur = Math.max(1, step);
        for (let p = 0; p < W * W; p++) {
          const k = map[p];
          if (k < 0 || F[k] < 0) { buf[p] = bgv; continue; }
          const f = F[k] / cur;
          const edge = cur - F[k] < cur * 0.04 ? 1.25 : 1;
          const li = Math.min(255, Math.round((0.15 + 0.85 * f) * 255)) * 3;
          const r = Math.min(255, LUT[li] * edge), g = Math.min(255, LUT[li + 1] * edge), b = Math.min(255, LUT[li + 2] * edge);
          buf[p] = (255 << 24) | (b << 16) | (g << 8) | r;
        }
        ctx.putImageData(img, 0, 0);
        if (final && "filter" in ctx) {          // soft glow
          ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.55; ctx.filter = `blur(${W / 90}px)`;
          ctx.drawImage(ctx.canvas, 0, 0); ctx.restore();
        }
      }
      function one() {
        while (ph < phases.length - 1 && rad >= phases[ph][0] * R) { ph++; [, alpha, beta, gamma] = phases[ph]; }
        const b = Math.min(c - 1, rad + margin), lo = c - b, hi = c + b;
        for (let i = lo; i <= hi; i++) for (let j = lo; j <= hi; j++) {
          const k = i * N + j;
          rec[k] = (s[k] >= 1 || s[k - N] >= 1 || s[k + N] >= 1 || s[k - 1] >= 1 || s[k + 1] >= 1 || s[k + N - 1] >= 1 || s[k - N + 1] >= 1) ? 1 : 0;
        }
        for (let i = lo; i <= hi; i++) for (let j = lo; j <= hi; j++) {
          const k = i * N + j;
          if (dist[k] > b - 1) { sn[k] = beta; continue; }
          const u = (q) => rec[q] ? 0 : s[q];
          const uk = u(k), avg = (u(k - N) + u(k + N) + u(k - 1) + u(k + 1) + u(k + N - 1) + u(k - N + 1)) / 6;
          sn[k] = uk + alpha / 2 * (avg - uk) + (rec[k] ? s[k] + gamma : 0);
        }
        step++;
        for (let i = lo; i <= hi; i++) for (let j = lo; j <= hi; j++) {
          const k = i * N + j;
          if (sn[k] >= 1 && s[k] < 1) { F[k] = step; if (dist[k] > rad) rad = dist[k]; }
          s[k] = sn[k];
        }
        if (rad >= R - 1 || step > 30000) done = true;
      }
      let frames = 0;
      return {
        step(ms) {
          if (done) return 1;
          const t0 = performance.now();
          while (!done && performance.now() - t0 < ms) one();
          if (done || ++frames % 3 === 0) draw(done);
          return done ? 1 : Math.min(0.99, rad / (R - 1));
        }
      };
    }
  });

  // ================= 5. Clifford attractor =================
  C.push({
    id: "clifford", icon: "☄",
    name: { en: "Clifford attractor", de: "Clifford-Attraktor" },
    info: { en: "x′ = sin(a·y) + c·cos(a·x),  y′ = sin(b·x) + d·cos(b·y). One point jumps millions of times; where it lands often, the picture glows.",
            de: "x′ = sin(a·y) + c·cos(a·x),  y′ = sin(b·x) + d·cos(b·y). Ein Punkt springt millionenfach; wo er oft landet, leuchtet das Bild." },
    params: [
      { id: "a", type: "range", min: -3, max: 3, step: 0.01, v: -1.4, l: { en: "a", de: "a" } },
      { id: "b", type: "range", min: -3, max: 3, step: 0.01, v: 1.6, l: { en: "b", de: "b" } },
      { id: "c", type: "range", min: -3, max: 3, step: 0.01, v: 1.0, l: { en: "c", de: "c" } },
      { id: "d", type: "range", min: -3, max: 3, step: 0.01, v: 0.7, l: { en: "d", de: "d" } },
      { id: "pts", type: "range", min: 1, max: 20, step: 1, v: 8, l: { en: "Points (millions)", de: "Punkte (Millionen)" } },
      { id: "gamma", type: "range", min: 0.3, max: 1.5, step: 0.05, v: 0.6, l: { en: "Contrast", de: "Kontrast" } },
      { id: "pal", type: "select", v: "fire", l: { en: "Colours", de: "Farben" }, o: palOpts() },
      { id: "bg", type: "color", v: "#04050a", l: { en: "Background", de: "Hintergrund" } },
    ],
    presets: [
      { n: { en: "Veil", de: "Schleier" }, v: { a: -1.4, b: 1.6, c: 1.0, d: 0.7, pal: "fire" } },
      { n: { en: "Nebula", de: "Nebel" }, v: { a: 1.7, b: 1.7, c: 0.6, d: 1.2, pal: "neon" } },
      { n: { en: "Silk", de: "Seide" }, v: { a: -1.7, b: 1.3, c: -0.1, d: -1.2, pal: "ice" } },
      { n: { en: "Flame", de: "Flamme" }, v: { a: -1.7, b: 1.8, c: -1.9, d: -0.4, pal: "gold" } },
      { n: { en: "Orchid", de: "Orchidee" }, v: { a: -1.8, b: -2.0, c: -0.5, d: -0.9, pal: "sunset" } },
      { n: { en: "Wave", de: "Welle" }, v: { a: 1.5, b: -1.8, c: 1.6, d: 0.9, pal: "ocean" } },
    ],
    random: () => ({ a: +rnd(-2.2, 2.2).toFixed(2), b: +rnd(-2.2, 2.2).toFixed(2), c: +rnd(-1.8, 1.8).toFixed(2), d: +rnd(-1.8, 1.8).toFixed(2),
                     pal: pick(Object.keys(PALETTES)) }),
    create(ctx, W, P) { return densityCreator(ctx, W, P, (x, y) => [Math.sin(P.a * y) + P.c * Math.cos(P.a * x), Math.sin(P.b * x) + P.d * Math.cos(P.b * y)], null); }
  });

  // shared: density picture from an iterated map (attractor, fern)
  function densityCreator(ctx, W, P, map, colourOf) {
    let x = 0.1, y = 0.1;
    for (let i = 0; i < 100; i++) [x, y] = map(x, y, i);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 40000; i++) { [x, y] = map(x, y, i); if (i > 100) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    const span = Math.max(x1 - x0, y1 - y0) * 1.08 || 1, cxw = (x0 + x1) / 2, cyw = (y0 + y1) / 2;
    const H = new Float32Array(W * W), Cc = colourOf ? new Float32Array(W * W) : null;
    const total = P.pts * 1e6; let done = 0;
    const img = ctx.createImageData(W, W), buf = new Uint32Array(img.data.buffer), bg = hex(P.bg), LUT = palLUT(P.pal);
    const flipY = !!P.flipY;
    function draw() {
      let mx = 0; for (let i = 0; i < H.length; i++) if (H[i] > mx) mx = H[i];
      const lm = Math.log(1 + mx) || 1;
      for (let p = 0; p < W * W; p++) {
        const h = H[p];
        if (h <= 0) { buf[p] = (255 << 24) | (bg[2] << 16) | (bg[1] << 8) | bg[0]; continue; }
        const v = Math.pow(Math.log(1 + h) / lm, P.gamma);
        const li = Math.max(0, Math.min(255, Math.round((Cc ? Cc[p] / h : v) * 255))) * 3;
        const a = Math.min(1, v * 1.4), wh = Math.max(0, v - 0.8) * 2.5;      // bright cores turn white
        const r = bg[0] + (LUT[li] - bg[0]) * a + (255 - LUT[li]) * wh * a;
        const g = bg[1] + (LUT[li + 1] - bg[1]) * a + (255 - LUT[li + 1]) * wh * a;
        const b = bg[2] + (LUT[li + 2] - bg[2]) * a + (255 - LUT[li + 2]) * wh * a;
        buf[p] = (255 << 24) | (Math.min(255, Math.round(b)) << 16) | (Math.min(255, Math.round(g)) << 8) | Math.min(255, Math.round(r));
      }
      ctx.putImageData(img, 0, 0);
    }
    return {
      step(ms) {
        if (done >= total) return 1;
        const t0 = performance.now();
        while (done < total && performance.now() - t0 < ms) {
          for (let i = 0; i < 20000; i++) {
            [x, y] = map(x, y, done + i);
            const px = Math.floor((x - cxw) / span * W + W / 2);
            const py = Math.floor((flipY ? -(y - cyw) : (y - cyw)) / span * W + W / 2);
            if (px >= 0 && py >= 0 && px < W && py < W) { const q = py * W + px; H[q] += 1; if (Cc) Cc[q] += colourOf(x, y, y0, y1); }
          }
          done += 20000;
        }
        draw();
        return Math.min(1, done / total);
      }
    };
  }

  // ================= 6. Barnsley fern =================
  const FERNS = {
    classic: [[0, 0, 0, 0.16, 0, 0, 0.01], [0.85, 0.04, -0.04, 0.85, 0, 1.6, 0.85], [0.2, -0.26, 0.23, 0.22, 0, 1.6, 0.07], [-0.15, 0.28, 0.26, 0.24, 0, 0.44, 0.07]],
    culcita: [[0, 0, 0, 0.25, 0, -0.14, 0.02], [0.85, 0.02, -0.02, 0.83, 0, 1, 0.84], [0.09, -0.28, 0.3, 0.11, 0, 0.6, 0.07], [-0.09, 0.28, 0.3, 0.09, 0, 0.7, 0.07]],
    cyclosorus: [[0, 0, 0, 0.25, 0, -0.4, 0.02], [0.95, 0.005, -0.005, 0.93, -0.002, 0.5, 0.84], [0.035, -0.2, 0.16, 0.04, -0.09, 0.02, 0.07], [-0.04, 0.2, 0.16, 0.04, 0.083, 0.12, 0.07]],
    fishbone: [[0, 0, 0, 0.25, 0, -0.4, 0.02], [0.95, 0.002, -0.002, 0.93, -0.002, 0.5, 0.84], [0.035, -0.11, 0.27, 0.01, -0.05, 0.005, 0.07], [-0.04, 0.11, 0.27, 0.01, 0.047, 0.06, 0.07]],
  };
  C.push({
    id: "fern", icon: "❦",
    name: { en: "Barnsley fern", de: "Barnsley-Farn" },
    info: { en: "Four simple maps, picked at random again and again. The points land on a fern whose every frond is a smaller copy of the whole fern.",
            de: "Vier einfache Abbildungen, immer wieder zufällig gewählt. Die Punkte landen auf einem Farn, dessen Wedel alle kleinere Kopien des ganzen Farns sind." },
    params: [
      { id: "species", type: "select", v: "classic", l: { en: "Species", de: "Art" },
        o: [{ v: "classic", l: { en: "Black spleenwort (classic)", de: "Schwarzstieliger Streifenfarn (klassisch)" } },
            { v: "culcita", l: { en: "Culcita", de: "Culcita" } }, { v: "cyclosorus", l: { en: "Cyclosorus", de: "Cyclosorus" } },
            { v: "fishbone", l: { en: "Fishbone", de: "Fischgräte" } }] },
      { id: "curl", type: "range", min: -0.06, max: 0.06, step: 0.002, v: 0.0, l: { en: "Curl", de: "Krümmung" } },
      { id: "spread", type: "range", min: 0.7, max: 1.3, step: 0.01, v: 1.0, l: { en: "Leaflet spread", de: "Fiederbreite" } },
      { id: "pts", type: "range", min: 1, max: 12, step: 1, v: 5, l: { en: "Points (millions)", de: "Punkte (Millionen)" } },
      { id: "gamma", type: "range", min: 0.3, max: 1.5, step: 0.05, v: 0.55, l: { en: "Contrast", de: "Kontrast" } },
      { id: "pal", type: "select", v: "ocean", l: { en: "Colours (bottom → top)", de: "Farben (unten → oben)" }, o: palOpts() },
      { id: "bg", type: "color", v: "#03060a", l: { en: "Background", de: "Hintergrund" } },
    ],
    presets: [
      { n: { en: "Classic", de: "Klassisch" }, v: { species: "classic", curl: 0, spread: 1, pal: "ocean" } },
      { n: { en: "Curled", de: "Eingerollt" }, v: { species: "classic", curl: 0.04, spread: 1.05, pal: "gold" } },
      { n: { en: "Culcita", de: "Culcita" }, v: { species: "culcita", curl: 0, spread: 1, pal: "neon" } },
      { n: { en: "Fishbone", de: "Fischgräte" }, v: { species: "fishbone", curl: -0.02, spread: 1, pal: "ice" } },
    ],
    random: () => ({ species: pick(Object.keys(FERNS)), curl: +rnd(-0.04, 0.04).toFixed(3), spread: +rnd(0.85, 1.15).toFixed(2), pal: pick(Object.keys(PALETTES)) }),
    create(ctx, W, P) {
      const f = FERNS[P.species].map(r => r.slice());
      f[1][1] += P.curl; f[1][2] -= P.curl;
      f[2][0] *= P.spread; f[2][3] *= P.spread; f[3][0] *= P.spread; f[3][3] *= P.spread;
      const cum = []; let s = 0; for (const r of f) { s += r[6]; cum.push(s); }
      const map = (x, y) => {
        const u = Math.random() * s; let k = 0; while (k < 3 && u > cum[k]) k++;
        const r = f[k]; return [r[0] * x + r[1] * y + r[4], r[2] * x + r[3] * y + r[5]];
      };
      return densityCreator(ctx, W, Object.assign({ flipY: true }, P), map, (x, y, y0, y1) => (y - y0) / (y1 - y0 || 1));
    }
  });

  // ================= 7. Superformula =================
  C.push({
    id: "superformula", icon: "✿",
    name: { en: "Superformula", de: "Superformel" },
    info: { en: "r(φ) = ( |cos(mφ/4)/a|^n2 + |sin(mφ/4)/b|^n3 )^(−1/n1). Six numbers make flowers, stars, gears and shells. Several turned, shrinking copies give a mandala.",
            de: "r(φ) = ( |cos(mφ/4)/a|^n2 + |sin(mφ/4)/b|^n3 )^(−1/n1). Sechs Zahlen ergeben Blumen, Sterne, Zahnräder und Muscheln. Mehrere gedrehte, kleiner werdende Kopien ergeben ein Mandala." },
    params: [
      { id: "m", type: "range", min: 0, max: 24, step: 1, v: 7, l: { en: "m (symmetry)", de: "m (Symmetrie)" } },
      { id: "n1", type: "range", min: 0.1, max: 20, step: 0.1, v: 0.3, l: { en: "n1", de: "n1" } },
      { id: "n2", type: "range", min: 0.1, max: 20, step: 0.1, v: 1.7, l: { en: "n2", de: "n2" } },
      { id: "n3", type: "range", min: 0.1, max: 20, step: 0.1, v: 1.7, l: { en: "n3", de: "n3" } },
      { id: "layers", type: "range", min: 1, max: 60, step: 1, v: 28, l: { en: "Layers", de: "Ebenen" } },
      { id: "shrink", type: "range", min: 0.85, max: 0.995, step: 0.005, v: 0.955, l: { en: "Shrink per layer", de: "Verkleinerung je Ebene" } },
      { id: "twist", type: "range", min: -20, max: 20, step: 0.5, v: 4, l: { en: "Twist per layer (°)", de: "Drehung je Ebene (°)" } },
      { id: "width", type: "range", min: 0.4, max: 5, step: 0.1, v: 1.4, l: { en: "Line width", de: "Linienbreite" } },
      { id: "fill", type: "check", v: false, l: { en: "Filled layers", de: "Gefüllte Ebenen" } },
      { id: "pal", type: "select", v: "sunset", l: { en: "Colours", de: "Farben" }, o: palOpts() },
      { id: "bg", type: "color", v: "#06050c", l: { en: "Background", de: "Hintergrund" } },
      { id: "glow", type: "check", v: true, l: { en: "Glowing lines", de: "Leuchtende Linien" } },
    ],
    presets: [
      { n: { en: "Star flower", de: "Sternblume" }, v: { m: 7, n1: 0.3, n2: 1.7, n3: 1.7, layers: 28, twist: 4, pal: "sunset", fill: false } },
      { n: { en: "Gear", de: "Zahnrad" }, v: { m: 16, n1: 0.6, n2: 0.6, n3: 12, layers: 18, twist: 2, pal: "gold", fill: false } },
      { n: { en: "Lotus", de: "Lotus" }, v: { m: 5, n1: 2, n2: 7, n3: 7, layers: 24, twist: 0, pal: "rainbow", fill: true } },
      { n: { en: "Spiral shell", de: "Spiralmuschel" }, v: { m: 3, n1: 4.5, n2: 10, n3: 10, layers: 50, twist: 9, shrink: 0.94, pal: "ocean" } },
      { n: { en: "Snow star", de: "Schneestern" }, v: { m: 6, n1: 0.25, n2: 0.6, n3: 0.6, layers: 20, twist: 0, pal: "ice" } },
    ],
    random: () => ({ m: rint(2, 16), n1: +rnd(0.2, 6).toFixed(1), n2: +rnd(0.3, 10).toFixed(1), n3: +rnd(0.3, 10).toFixed(1),
                     layers: rint(6, 45), twist: +rnd(-10, 10).toFixed(1), fill: Math.random() < 0.3, pal: pick(Object.keys(PALETTES)) }),
    create(ctx, W, P) {
      clear(ctx, W, P.bg);
      const M = 1440, base = new Float32Array(M);
      let mx = 1e-9;
      for (let i = 0; i < M; i++) {
        const ph = TAU * i / M, t1 = Math.pow(Math.abs(Math.cos(P.m * ph / 4)), P.n2), t2 = Math.pow(Math.abs(Math.sin(P.m * ph / 4)), P.n3);
        let r = Math.pow(t1 + t2, -1 / P.n1); if (!isFinite(r)) r = 0; base[i] = r; mx = Math.max(mx, r);
      }
      const L = P.layers | 0; let k = 0;
      return {
        step(ms) {
          const t0 = performance.now();
          while (k < L && performance.now() - t0 < ms) {
            const sc = 0.46 * W / mx * Math.pow(P.shrink, k), rot = k * P.twist * Math.PI / 180, c = pal(P.pal, L > 1 ? k / (L - 1) : 0.5);
            ctx.beginPath();
            for (let i = 0; i <= M; i++) {
              const ph = TAU * (i % M) / M, r = base[i % M] * sc;
              const x = W / 2 + r * Math.cos(ph + rot), y = W / 2 - r * Math.sin(ph + rot);
              i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            }
            ctx.closePath();
            if (P.fill) { ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = rgb(c, 0.16); ctx.fill(); }
            ctx.globalCompositeOperation = P.glow ? "lighter" : "source-over";
            ctx.lineWidth = P.width * W / 1080; ctx.strokeStyle = rgb(c, P.glow ? 0.7 : 0.95); ctx.stroke();
            k++;
          }
          return L ? k / L : 1;
        }
      };
    }
  });

  // ================= 8. String art =================
  C.push({
    id: "stringart", icon: "◎",
    name: { en: "String art (times table)", de: "Fadenbild (Einmaleins)" },
    info: { en: "Pins on a circle, a thread from every pin n to pin n × table. Table 2 draws a heart (cardioid), 3 a nephroid – and every other number something new.",
            de: "Nägel auf einem Kreis, ein Faden von jedem Nagel n zum Nagel n × Reihe. Die 2er-Reihe zeichnet ein Herz (Kardioide), die 3er eine Nephroide – und jede andere Zahl etwas Neues." },
    params: [
      { id: "pins", type: "range", min: 30, max: 720, step: 1, v: 300, l: { en: "Pins", de: "Nägel" } },
      { id: "mult", type: "range", min: 1, max: 120, step: 0.01, v: 2, l: { en: "Times table", de: "Einmaleins-Reihe" } },
      { id: "alpha", type: "range", min: 0.1, max: 1, step: 0.05, v: 0.6, l: { en: "Thread strength", de: "Fadenstärke" } },
      { id: "width", type: "range", min: 0.3, max: 3, step: 0.1, v: 0.8, l: { en: "Thread width", de: "Fadenbreite" } },
      { id: "pal", type: "select", v: "xmas", l: { en: "Colours", de: "Farben" }, o: palOpts() },
      { id: "bg", type: "color", v: "#07060c", l: { en: "Background", de: "Hintergrund" } },
      { id: "glow", type: "check", v: true, l: { en: "Glowing threads", de: "Leuchtende Fäden" } },
      { id: "ring", type: "check", v: true, l: { en: "Show the pins", de: "Nägel zeigen" } },
    ],
    presets: [
      { n: { en: "Heart (2)", de: "Herz (2)" }, v: { mult: 2, pins: 300, pal: "xmas" } },
      { n: { en: "Nephroid (3)", de: "Nephroide (3)" }, v: { mult: 3, pins: 300, pal: "gold" } },
      { n: { en: "Flower (21)", de: "Blume (21)" }, v: { mult: 21, pins: 400, pal: "sunset", alpha: 0.45 } },
      { n: { en: "Mandala (34)", de: "Mandala (34)" }, v: { mult: 34, pins: 500, pal: "neon", alpha: 0.4 } },
      { n: { en: "Moiré (99)", de: "Moiré (99)" }, v: { mult: 99, pins: 600, pal: "ice", alpha: 0.35 } },
    ],
    random: () => ({ pins: rint(150, 600), mult: pick([2, 3, 4, 5, 7, 9, 11, 13, 21, 29, 34, 51, 62, 99, +rnd(2, 60).toFixed(2)]), pal: pick(Object.keys(PALETTES)) }),
    create(ctx, W, P) {
      clear(ctx, W, P.bg);
      const N = P.pins | 0, R = 0.45 * W, cx = W / 2;
      const pt = (i) => { const a = Math.PI / 2 + TAU * (i % N) / N; return [cx + R * Math.cos(a), cx + R * Math.sin(a)]; };
      if (P.ring) {
        ctx.fillStyle = "rgba(255,230,170,0.85)";
        for (let i = 0; i < N; i++) { const [x, y] = pt(i); ctx.beginPath(); ctx.arc(x, y, Math.max(0.7, W / 900), 0, TAU); ctx.fill(); }
      }
      let i = 0;
      return {
        step(ms) {
          const t0 = performance.now();
          ctx.lineWidth = P.width * W / 1080;
          ctx.globalCompositeOperation = P.glow ? "lighter" : "source-over";
          while (i < N && performance.now() - t0 < ms) {
            const a = Math.PI / 2 + TAU * i / N, b = Math.PI / 2 + TAU * ((i * P.mult) % N) / N;
            ctx.strokeStyle = rgb(pal(P.pal, i / N), P.alpha);
            ctx.beginPath(); ctx.moveTo(cx + R * Math.cos(a), cx + R * Math.sin(a)); ctx.lineTo(cx + R * Math.cos(b), cx + R * Math.sin(b)); ctx.stroke();
            i++;
          }
          return i / N;
        }
      };
    }
  });

  // ================= 9. Spinning circles (Fourier) =================
  const CIRC_SHAPES = [
    ["xmas_tree", "Christmas tree", "Weihnachtsbaum"], ["flake_fern", "Snowflake (fern arms)", "Schneeflocke (Farnarme)"],
    ["flake_plate", "Snowflake (star plate)", "Schneeflocke (Sternplatte)"], ["star", "Star", "Stern"], ["heart", "Heart", "Herz"],
    ["eiffel", "Eiffel Tower", "Eiffelturm"], ["liberty", "Statue of Liberty", "Freiheitsstatue"], ["bigben", "Big Ben", "Big Ben"],
    ["pisa", "Leaning Tower of Pisa", "Schiefer Turm von Pisa"], ["taj", "Taj Mahal", "Taj Mahal"],
    ["brandenburg", "Brandenburg Gate", "Brandenburger Tor"], ["k_trinity", "Celtic trinity knot", "Keltischer Dreifaltigkeitsknoten"],
    ["k_trinity_c", "Trinity knot with circle", "Dreifaltigkeitsknoten mit Kreis"], ["k_heart", "Celtic heart", "Keltisches Herz"],
    ["k_endless", "Endless knot", "Endloser Knoten"], ["k_dara", "Dara knot", "Dara-Knoten"], ["k_star", "Celtic star", "Keltischer Stern"],
  ];
  const _circCache = {};
  function circShape(id) {                  // -> {x, y (Float64Array, y down), hid (Uint8Array)}
    if (_circCache[id]) return _circCache[id];
    const S = (window.MatArtCircleShapes || {})[id] || (window.MatArtCircleShapes || {}).star;
    if (!S) return null;
    const bin = atob(S.d), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const q = new Int16Array(buf), n = S.n, x = new Float64Array(n), y = new Float64Array(n), hid = new Uint8Array(n);
    for (let i = 0; i < n; i++) { x[i] = q[2 * i] / 30000; y[i] = -q[2 * i + 1] / 30000; }
    S.h.forEach(([a, b]) => { for (let i = a; i < b; i++) hid[i] = 1; });
    return (_circCache[id] = { x, y, hid, n });
  }
  function circCoeffs(sh) {                 // discrete Fourier transform: one circle per frequency
    if (sh.co) return sh.co;
    const n = sh.n, co = [];
    for (let k = -Math.floor(n / 2) + 1; k <= Math.floor(n / 2); k++) {
      let re = 0, im = 0;
      for (let j = 0; j < n; j++) {
        const a = -TAU * k * j / n, c = Math.cos(a), s = Math.sin(a);
        re += sh.x[j] * c - sh.y[j] * s; im += sh.x[j] * s + sh.y[j] * c;
      }
      re /= n; im /= n;
      co.push({ k, re, im, r: Math.hypot(re, im) });
    }
    co.sort((a, b) => b.r - a.r);
    return (sh.co = co);
  }
  C.push({
    id: "circles", icon: "◍",
    name: { en: "Spinning circles (Fourier)", de: "Drehende Kreise (Fourier)" },
    info: { en: "Circles of different sizes spin at different speeds, each on the rim of the one before. The tip of the last circle draws a picture – with enough circles, any outline. This is a Fourier series.",
            de: "Kreise verschiedener Größe drehen sich verschieden schnell, jeder auf dem Rand des vorigen. Die Spitze des letzten Kreises zeichnet ein Bild – mit genug Kreisen jede Umrisslinie. Das ist eine Fourier-Reihe." },
    params: [
      { id: "shape", type: "select", v: "xmas_tree", l: { en: "Picture", de: "Bild" }, o: CIRC_SHAPES.map(([v, en, de]) => ({ v, l: { en, de } })) },
      { id: "n", type: "range", min: 1, max: 300, step: 1, v: 150, l: { en: "Number of circles", de: "Anzahl der Kreise" } },
      { id: "secs", type: "range", min: 3, max: 30, step: 1, v: 10, l: { en: "Drawing time (s)", de: "Zeichendauer (s)" } },
      { id: "width", type: "range", min: 0.5, max: 6, step: 0.1, v: 2.4, l: { en: "Line width", de: "Linienbreite" } },
      { id: "pal", type: "select", v: "ice", l: { en: "Colours", de: "Farben" }, o: palOpts() },
      { id: "bg", type: "color", v: "#05070d", l: { en: "Background", de: "Hintergrund" } },
      { id: "glow", type: "check", v: true, l: { en: "Glowing lines", de: "Leuchtende Linien" } },
      { id: "circ", type: "check", v: true, l: { en: "Show the circles", de: "Kreise zeigen" } },
      { id: "keep", type: "check", v: false, l: { en: "Keep the circles in the finished picture", de: "Kreise im fertigen Bild behalten" } },
    ],
    presets: [
      { n: { en: "Christmas tree", de: "Weihnachtsbaum" }, v: { shape: "xmas_tree", n: 150, pal: "xmas" } },
      { n: { en: "Snowflake", de: "Schneeflocke" }, v: { shape: "flake_fern", n: 220, pal: "ice" } },
      { n: { en: "Eiffel Tower", de: "Eiffelturm" }, v: { shape: "eiffel", n: 300, pal: "ice", width: 2 } },
      { n: { en: "Heart, 12 circles", de: "Herz, 12 Kreise" }, v: { shape: "heart", n: 12, pal: "sunset", keep: true } },
      { n: { en: "Celtic trinity", de: "Keltische Dreifaltigkeit" }, v: { shape: "k_trinity", n: 200, pal: "gold" } },
      { n: { en: "Golden star", de: "Goldener Stern" }, v: { shape: "star", n: 40, pal: "gold", keep: true } },
    ],
    random: () => ({ shape: pick(CIRC_SHAPES)[0], n: pick([8, 20, 40, 80, 150, 250, 300]), pal: pick(Object.keys(PALETTES)), keep: Math.random() < 0.4 }),
    create(ctx, W, P) {
      const sh = circShape(P.shape);
      if (!sh) { clear(ctx, W, P.bg); return { step: () => 1 }; }
      const co = circCoeffs(sh).slice(0, Math.max(1, P.n | 0));
      const M = 2400, sc = 0.80 * W, cx = W / 2, cy = W / 2;
      const tx = new Float32Array(M + 1), ty = new Float32Array(M + 1), hid = new Uint8Array(M + 1);
      for (let m = 0; m <= M; m++) {                 // where the pen is at every moment
        const t = m / M; let x = 0, y = 0;
        for (const c of co) { const a = TAU * c.k * t, cs = Math.cos(a), sn = Math.sin(a); x += c.re * cs - c.im * sn; y += c.re * sn + c.im * cs; }
        tx[m] = cx + x * sc; ty[m] = cy + y * sc;
        hid[m] = sh.hid[Math.min(sh.n - 1, Math.floor(t * sh.n))];
      }
      const lw = P.width * W / 1080, t0 = { v: 0 };
      function drawTrace(upto) {
        ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = lw;
        ctx.globalCompositeOperation = P.glow ? "lighter" : "source-over";
        const CH = 12;
        for (let a = 0; a < upto; a += CH) {
          const b = Math.min(upto, a + CH);
          ctx.beginPath(); let open = false;
          for (let m = a; m < b; m++) {
            if (hid[m] || hid[m + 1]) { open = false; continue; }
            if (!open) { ctx.moveTo(tx[m], ty[m]); open = true; }
            ctx.lineTo(tx[m + 1], ty[m + 1]);
          }
          const c = pal(P.pal, 0.25 + 0.75 * (a / M));
          if (P.glow) { ctx.strokeStyle = rgb(c, 0.22); ctx.lineWidth = lw * 3.2; ctx.stroke(); ctx.lineWidth = lw; }
          ctx.strokeStyle = rgb(c, 0.95); ctx.stroke();
        }
      }
      function drawCircles(t) {
        ctx.globalCompositeOperation = "source-over";
        let x = cx, y = cy;
        const big = co.length > 60 ? 60 : co.length;          // the small ones are too small to see
        ctx.lineWidth = Math.max(1, W / 900);
        for (let i = 0; i < co.length; i++) {
          const c = co[i], a = TAU * c.k * t, r = c.r * sc;
          const nx = x + (c.re * Math.cos(a) - c.im * Math.sin(a)) * sc, ny = y + (c.re * Math.sin(a) + c.im * Math.cos(a)) * sc;
          if (i < big && r > 0.6) {
            const col = pal("rainbow", (i * 0.137) % 1);
            ctx.strokeStyle = rgb(col, 0.28 + 0.3 * (1 - i / big));
            ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
            ctx.strokeStyle = "rgba(255,255,255,0.55)";
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
          }
          x = nx; y = ny;
        }
        ctx.fillStyle = "#fff6c8"; ctx.shadowColor = "#ffd46e"; ctx.shadowBlur = W / 60;
        ctx.beginPath(); ctx.arc(x, y, Math.max(2.5, W / 220), 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
      }
      return {
        step() {
          let pr = 1;
          if (!P._fast) { const now = performance.now(); if (!t0.v) t0.v = now; pr = Math.min(1, (now - t0.v) / (P.secs * 1000)); }
          clear(ctx, W, P.bg);
          const upto = Math.round(pr * M);
          drawTrace(upto);
          if (P.circ && (pr < 1 || P.keep)) drawCircles(pr >= 1 ? 0 : upto / M);
          return pr;
        }
      };
    }
  });

  // ================= 10. Celtic knot =================
  const KNOT_LIST = [
    ["trinity", "Trinity knot", "Dreifaltigkeitsknoten"], ["trinity_c", "Trinity with circle", "Dreifaltigkeit mit Kreis"],
    ["quaternary", "Quaternary knot", "Vierpassknoten"], ["solomon", "Solomon's knot", "Salomonsknoten"],
    ["endless", "Endless knot", "Endloser Knoten"], ["square", "Square knot (Book of Kells)", "Quadratknoten (Book of Kells)"],
    ["dara", "Dara knot", "Dara-Knoten"], ["heart", "Celtic heart", "Keltisches Herz"], ["cross", "Celtic cross", "Keltisches Kreuz"],
    ["shield", "Round shield", "Runder Schild"], ["flower", "Eight-petal flower", "Achtblättrige Blume"],
    ["ring", "Woven ring", "Geflochtener Ring"], ["rosette", "Mandala rosette", "Mandala-Rosette"], ["star8", "8-point star", "Achtzackiger Stern"],
  ];
  const _knotCache = {};
  function knotData(id) {
    if (_knotCache[id]) return _knotCache[id];
    const K = (window.MatArtKnots || {})[id] || (window.MatArtKnots || {}).trinity;
    if (!K) return null;
    const loops = K.l.map(b64 => {
      const bin = atob(b64), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const q = new Int16Array(buf), n = q.length / 3, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
      for (let i = 0; i < n; i++) { x[i] = q[3 * i] / 30000; y[i] = q[3 * i + 1] / 30000; z[i] = q[3 * i + 2] / 1000; }
      return { x, y, z, n };
    });
    return (_knotCache[id] = { loops, w: K.w });
  }
  const mix = (a, b, f) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * f));
  C.push({
    id: "celtic", icon: "☘",
    name: { en: "Celtic knot", de: "Keltischer Knoten" },
    info: { en: "One or more endless bands weave over and under each other – never two overs or two unders in a row. Every knot here is built on a grid of crossings, like the old Celtic patterns.",
            de: "Ein oder mehrere endlose Bänder laufen abwechselnd über- und untereinander – nie zweimal hintereinander oben oder unten. Jeder Knoten hier ist auf einem Gitter aus Kreuzungen gebaut, wie die alten keltischen Muster." },
    params: [
      { id: "knot", type: "select", v: "trinity", l: { en: "Knot", de: "Knoten" }, o: KNOT_LIST.map(([v, en, de]) => ({ v, l: { en, de } })) },
      { id: "look", type: "select", v: "tube", l: { en: "Look", de: "Aussehen" },
        o: [{ v: "tube", l: { en: "Round 3D strands", de: "Runde 3D-Stränge" } }, { v: "ribbon", l: { en: "Flat ribbon with outline", de: "Flaches Band mit Kontur" } },
            { v: "line", l: { en: "Fine line (gaps at the unders)", de: "Feine Linie (Lücken unten)" } }] },
      { id: "thick", type: "range", min: 0.3, max: 1.6, step: 0.05, v: 1, l: { en: "Strand width", de: "Strangbreite" } },
      { id: "cmode", type: "select", v: "loop", l: { en: "Colouring", de: "Färbung" },
        o: [{ v: "loop", l: { en: "One colour per band", de: "Eine Farbe pro Band" } }, { v: "along", l: { en: "Colours along the band", de: "Farben entlang des Bands" } },
            { v: "one", l: { en: "One colour", de: "Eine Farbe" } }] },
      { id: "pal", type: "select", v: "gold", l: { en: "Colours", de: "Farben" }, o: palOpts() },
      { id: "outline", type: "color", v: "#0b0905", l: { en: "Outline", de: "Kontur" } },
      { id: "bg", type: "color", v: "#07080d", l: { en: "Background", de: "Hintergrund" } },
      { id: "secs", type: "range", min: 1, max: 12, step: 0.5, v: 4, l: { en: "Drawing time (s)", de: "Zeichendauer (s)" } },
    ],
    presets: [
      { n: { en: "Golden trinity", de: "Goldene Dreifaltigkeit" }, v: { knot: "trinity", look: "tube", pal: "gold", cmode: "one" } },
      { n: { en: "Book of Kells", de: "Book of Kells" }, v: { knot: "square", look: "ribbon", pal: "rainbow", cmode: "loop", bg: "#efe3c4", outline: "#2a1a08", thick: 0.9 } },
      { n: { en: "Neon endless knot", de: "Neon-Endlosknoten" }, v: { knot: "endless", look: "tube", pal: "neon", cmode: "along" } },
      { n: { en: "Rose heart", de: "Rosé-Herz" }, v: { knot: "heart", look: "tube", pal: "sunset", cmode: "along", thick: 0.85 } },
      { n: { en: "Gold line Dara", de: "Goldlinie Dara" }, v: { knot: "dara", look: "line", pal: "gold", cmode: "one", thick: 0.5 } },
      { n: { en: "Christmas shield", de: "Weihnachtsschild" }, v: { knot: "shield", look: "ribbon", pal: "xmas", cmode: "loop", thick: 0.9 } },
    ],
    random: () => ({ knot: pick(KNOT_LIST)[0], look: pick(["tube", "tube", "ribbon", "line"]), cmode: pick(["loop", "along", "one"]),
                     pal: pick(Object.keys(PALETTES)), thick: +rnd(0.6, 1.2).toFixed(2) }),
    create(ctx, W, P) {
      const K = knotData(P.knot);
      if (!K) { clear(ctx, W, P.bg); return { step: () => 1 }; }
      const sc = 0.84 * W, ox = W / 2, oy = W / 2;
      const bw = Math.max(1.2, K.w * sc * P.thick * (P.look === "line" ? 0.35 : 0.62));
      const nL = K.loops.length;
      const colour = (li, f) => {
        if (P.cmode === "one") return pal(P.pal, 0.62);
        if (P.cmode === "along") { const u = (f + li * 0.17) % 1; return pal(P.pal, 1 - Math.abs(2 * u - 1)); }   // there and back: no jump
        return pal(P.pal, nL > 1 ? 0.15 + 0.8 * li / (nL - 1) : 0.62);
      };
      const bgc = hex(P.bg);
      // crossings: where a band is on top (height at its maximum) - redrawn there so it lies over the other band
      const cross = [];
      K.loops.forEach((L, li) => {
        const n = L.n;
        for (let i = 0; i < n; i++) {
          const z = L.z[i];
          if (z > 0.97 && z >= L.z[(i + n - 1) % n] && z > L.z[(i + 1) % n]) cross.push({ li, i });
        }
      });
      const seg = (L) => { let d = 0; for (let i = 0; i < L.n; i++) { const j = (i + 1) % L.n; d += Math.hypot(L.x[j] - L.x[i], L.y[j] - L.y[i]); } return d * sc / L.n; };
      const segLen = K.loops.map(seg);
      const R = 1.2 * bw;                                     // size of the circle redrawn at a crossing
      const at = (L, i) => ((i % L.n) + L.n) % L.n;
      let g = ctx;                                             // where band() draws: the picture, or the patch canvas
      function trace(L, a, e) {                               // points a..e (may run past the end: wraps)
        g.beginPath(); g.moveTo(ox + L.x[at(L, a)] * sc, oy + L.y[at(L, a)] * sc);
        for (let i = a + 1; i <= e; i++) { const k = at(L, i); g.lineTo(ox + L.x[k] * sc, oy + L.y[k] * sc); }
      }
      // one band (or part of it) with outline and shading; long parts are split only for colours along the band
      function band(li, a, e, closed) {
        const L = K.loops[li], CH = P.cmode === "along" ? 24 : 1e9;
        g.lineJoin = "round"; g.lineCap = closed ? "butt" : "round";
        trace(L, a, e); if (closed) g.closePath();
        if (P.look === "line") { g.strokeStyle = P.bg; g.lineWidth = bw * 4.2; }
        else { g.strokeStyle = P.outline; g.lineWidth = bw * (P.look === "tube" ? 1.16 : 1.32); }
        g.stroke();
        const layers = P.look === "tube" ? [[1.0, 0.5], [0.86, 0.66], [0.72, 0.8], [0.58, 0.92], [0.44, 1.02], [0.3, 1.12], [0.16, 1.24]]
                     : P.look === "ribbon" ? [[1, 1], [0.12, 1.35]] : [[1, 1]];
        for (const [wf, lf] of layers) {
          g.lineWidth = bw * wf;
          for (let c0 = a; c0 < e; c0 += CH) {
            const c1 = Math.min(e, c0 + CH);
            const c = colour(li, at(L, (c0 + c1) >> 1) / L.n);
            g.strokeStyle = P.look === "tube" ? rgb(lf <= 1 ? mix(bgc.map(v => v * 0.2), c, lf) : mix(c, [255, 255, 255], (lf - 1) * 2.2))
                            : P.look === "ribbon" && lf > 1 ? rgb(mix(c, [255, 255, 255], 0.35), 0.7) : rgb(c);
            if (CH < 1e9 || !closed) { trace(L, c0, Math.min(e, c1 + 1)); } else { trace(L, a, e); g.closePath(); }
            g.stroke();
            if (CH >= 1e9) break;
          }
        }
      }
      const patch = document.createElement("canvas"); patch.width = patch.height = W; const pg = patch.getContext("2d");
      const t0 = { v: 0 };
      return {
        step() {
          let f = 1;
          if (!P._fast) { const now = performance.now(); if (!t0.v) t0.v = now; f = Math.min(1, (now - t0.v) / (P.secs * 1000)); }
          clear(ctx, W, P.bg);
          ctx.globalCompositeOperation = "source-over";
          const upto = K.loops.map(L => Math.floor(f * L.n));
          K.loops.forEach((L, li) => { if (f >= 1) band(li, 0, L.n, true); else if (upto[li] > 0) band(li, 0, upto[li], false); });
          for (const c of cross) {
            const L = K.loops[c.li];
            if (f < 1 && c.i + 2 > upto[c.li]) continue;
            const m = Math.ceil((R + 1.5 * bw) / Math.max(0.5, segLen[c.li]));
            let a = c.i - m, e = c.i + m;
            if (f < 1) { a = Math.max(0, a); e = Math.min(upto[c.li], e); }
            // the over band is drawn whole on a hidden canvas, then copied inside a small circle: no seams at the edge
            const px = ox + L.x[c.i] * sc, py = oy + L.y[c.i] * sc, x0 = Math.max(0, Math.floor(px - R - 2)), y0 = Math.max(0, Math.floor(py - R - 2));
            const sz = Math.ceil(2 * R + 4);
            pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(x0, y0, sz, sz);
            g = pg; band(c.li, a, e, false); g = ctx;
            ctx.save();
            ctx.beginPath(); ctx.arc(px, py, R, 0, TAU); ctx.clip();
            ctx.drawImage(patch, x0, y0, sz, sz, x0, y0, sz, sz);
            ctx.restore();
          }
          return f;
        }
      };
    }
  });

  const CFG = (window.MatArtConfig && window.MatArtConfig.creators) || {};
  window.MatArtCreators = { list: C.filter(x => CFG[x.id] !== false), all: C, PALETTES, pal };
})();
