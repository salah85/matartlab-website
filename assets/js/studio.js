/* MatArt Lab – studio page: tool list, controls, live drawing, share link, PNG download */
(function () {
  "use strict";
  const ML = window.MatArt, CR = window.MatArtCreators.list;
  const $ = (s, el = document) => el.querySelector(s);

  // ---- a drawing job on a canvas, frame by frame ----
  function Runner(canvas, onProgress) {
    let job = null, raf = 0, token = 0;
    function run(creator, P) {
      cancelAnimationFrame(raf);
      const my = ++token, ctx = canvas.getContext("2d");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.filter = "none";
      job = creator.create(ctx, canvas.width, P);
      const tick = () => {
        if (my !== token) return;
        const pr = job.step(14);
        onProgress && onProgress(pr);
        if (pr < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    return { run, stop() { token++; cancelAnimationFrame(raf); } };
  }
  ML.Runner = Runner;

  // render to completion (for downloads and small previews)
  ML.renderFull = function (creator, P, size, onProgress) {
    return new Promise((resolve) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = size;
      const ctx = cv.getContext("2d");
      const job = creator.create(ctx, size, Object.assign({}, P, { _fast: true }));
      const go = () => {
        const pr = job.step(40);
        onProgress && onProgress(pr);
        if (pr < 1) setTimeout(go, 0); else resolve(cv);
      };
      go();
    });
  };

  // watermark: logo + "MatArt Lab" + web address, bottom right (always on downloads)
  let _logo = null;
  function logo() {
    if (_logo) return _logo;
    _logo = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "assets/img/logo.png"; });
    return _logo;
  }
  ML.watermark = async function (cv) {
    const W = (window.MatArtConfig && window.MatArtConfig.watermark) || {};
    const size = cv.width, ctx = cv.getContext("2d"), pad = size / 34;
    const fs = Math.round(size / 40), fs2 = Math.round(size / 62);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over"; ctx.filter = "none"; ctx.globalAlpha = 0.85;
    ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
    ctx.shadowColor = "rgba(0,0,0,0.75)"; ctx.shadowBlur = size / 160;
    const x = size - pad, y2 = size - pad, y1 = y2 - fs2 * 1.45;
    ctx.fillStyle = "#ffffff"; ctx.font = `600 ${fs}px Poppins, sans-serif`;
    ctx.fillText(W.text || "MatArt Lab", x, y1);
    ctx.fillStyle = "#46e6ff"; ctx.font = `500 ${fs2}px Inter, sans-serif`;
    ctx.fillText(W.url || "matartlab.com", x, y2);
    if (W.logo !== false) {
      const im = await logo();
      if (im) {
        ctx.font = `600 ${fs}px Poppins, sans-serif`;
        const tw = Math.max(ctx.measureText(W.text || "MatArt Lab").width, 1);
        const ls = fs * 2.3;
        ctx.shadowBlur = 0; ctx.globalAlpha = 0.9;
        ctx.drawImage(im, x - tw - ls - fs * 0.35, y2 - ls + fs2 * 0.1, ls, ls);
      }
    }
    ctx.restore();
  };

  ML.defaults = (c) => Object.fromEntries(c.params.map(p => [p.id, p.v]));

  function initStudio() {
    const listEl = $("#tools"), panel = $("#controls"), canvas = $("#stage"), bar = $(".progress"), info = $("#tool-info");
    const status = $("#status");
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    canvas.width = canvas.height = small ? 720 : 1080;
    const runner = Runner(canvas, (pr) => {
      bar.style.width = (pr * 100).toFixed(1) + "%";
      status.textContent = pr >= 1 ? ML.t("create.done") : ML.t("create.drawing");
    });
    let cur = CR[0], P = ML.defaults(cur), timer = 0;

    function fromHash() {
      const h = decodeURIComponent(location.hash.slice(1));
      if (!h) return;
      const [id, q] = h.split("?");
      const c = CR.find(x => x.id === id);
      if (!c) return;
      cur = c; P = ML.defaults(c);
      if (q) q.split("&").forEach(kv => {
        const [k, v] = kv.split("=");
        const sp = c.params.find(p => p.id === k);
        if (!sp) return;
        P[k] = sp.type === "check" ? v === "1" : (sp.type === "range" ? parseFloat(v) : v);
      });
    }
    function toHash() {
      const def = ML.defaults(cur);
      const q = Object.keys(P).filter(k => P[k] !== def[k]).map(k => k + "=" + (typeof P[k] === "boolean" ? (P[k] ? 1 : 0) : P[k])).join("&");
      history.replaceState(null, "", "#" + cur.id + (q ? "?" + q : ""));
    }

    function buildList() {
      listEl.innerHTML = "";
      CR.forEach(c => {
        const b = document.createElement("button");
        b.innerHTML = `<i>${c.icon}</i><span>${ML.pick(c.name)}</span>`;
        b.className = c === cur ? "on" : "";
        b.onclick = () => { cur = c; P = ML.defaults(c); buildAll(); draw(); };
        listEl.append(b);
      });
    }
    function fmt(sp, v) {
      if (sp.type !== "range") return v;
      const st = sp.step;
      return st >= 1 ? String(Math.round(v)) : Number(v).toFixed(Math.min(4, Math.max(0, -Math.floor(Math.log10(st)))));
    }
    function buildControls() {
      panel.innerHTML = `<h3>${ML.t("create.presets")}</h3><div class="presets"></div><h3>${ML.t("create.settings")}</h3><div class="ctrls"></div>`;
      const pr = $(".presets", panel), box = $(".ctrls", panel);
      (cur.presets || []).forEach(p => {
        const b = document.createElement("button");
        b.textContent = ML.pick(p.n);
        b.onclick = () => { P = Object.assign(ML.defaults(cur), p.v); buildControls(); draw(); };
        pr.append(b);
      });
      cur.params.forEach(sp => {
        const d = document.createElement("div");
        d.className = "ctrl" + (sp.type === "check" ? " check" : "");
        const lab = ML.pick(sp.l);
        if (sp.type === "range") {
          d.innerHTML = `<label><span>${lab}</span><output>${fmt(sp, P[sp.id])}</output></label>
            <input type="range" min="${sp.min}" max="${sp.max}" step="${sp.step}" value="${P[sp.id]}">`;
          const inp = $("input", d), out = $("output", d);
          inp.oninput = () => { P[sp.id] = parseFloat(inp.value); out.textContent = fmt(sp, P[sp.id]); schedule(); };
        } else if (sp.type === "select") {
          d.innerHTML = `<label><span>${lab}</span></label><select>${sp.o.map(o => `<option value="${o.v}">${ML.pick(o.l)}</option>`).join("")}</select>`;
          const s = $("select", d); s.value = P[sp.id];
          s.onchange = () => { P[sp.id] = s.value; schedule(0); };
        } else if (sp.type === "color") {
          d.innerHTML = `<label><span>${lab}</span></label><input type="color" value="${P[sp.id]}">`;
          const s = $("input", d); s.oninput = () => { P[sp.id] = s.value; schedule(); };
        } else if (sp.type === "check") {
          d.innerHTML = `<label><input type="checkbox" ${P[sp.id] ? "checked" : ""}><span>${lab}</span></label>`;
          const s = $("input", d); s.onchange = () => { P[sp.id] = s.checked; schedule(0); };
        }
        box.append(d);
      });
    }
    function buildAll() {
      buildList(); buildControls();
      info.textContent = ML.pick(cur.info);
      $("#tool-name").textContent = ML.pick(cur.name);
    }
    function schedule(ms = 180) { clearTimeout(timer); timer = setTimeout(draw, ms); }
    function draw() { toHash(); runner.run(cur, Object.assign({}, P)); }

    $("#btn-redraw").onclick = draw;
    $("#btn-random").onclick = () => { P = Object.assign(ML.defaults(cur), cur.random()); buildControls(); draw(); };
    $("#btn-download").onclick = async () => {
      const size = parseInt($("#dl-size").value, 10), btn = $("#btn-download");
      btn.disabled = true;
      const cv = await ML.renderFull(cur, Object.assign({}, P), size, (pr) => { status.textContent = "⬇ " + Math.round(pr * 100) + " %"; });
      await ML.watermark(cv);
      cv.toBlob((blob) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `matartlab-${cur.id}-${Date.now().toString(36)}.png`;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        btn.disabled = false; status.textContent = ML.t("create.done");
      }, "image/png");
    };
    window.addEventListener("hashchange", () => { fromHash(); buildAll(); draw(); });
    document.addEventListener("langchange", () => buildAll());
    fromHash(); buildAll(); draw();
  }

  // small live previews (home page cards)
  async function initCards() {
    const cards = document.querySelectorAll("canvas[data-tool]");
    for (const cv of cards) {
      const c = CR.find(x => x.id === cv.dataset.tool);
      if (!c) continue;
      const P = Object.assign(ML.defaults(c), (c.presets && c.presets[+cv.dataset.preset || 0] || {}).v || {});
      if (P.pts) P.pts = Math.min(P.pts, 2);
      if (P.grains) P.grains = 20000;
      if (P.res) P.res = Math.min(P.res, 70);
      const S = 360, img = await ML.renderFull(c, P, S);
      cv.width = 468; cv.height = 360;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = P.bg || "#000"; ctx.fillRect(0, 0, 468, 360);
      ctx.drawImage(img, 54, 0);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("stage")) initStudio();
    if (document.querySelector("canvas[data-tool]")) setTimeout(initCards, 300);
  });
})();
