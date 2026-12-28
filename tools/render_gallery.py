"""Render 1080x1080 gallery pictures from the MatArt Lab generators.

    MATART_LAB=../matart-lab python3 tools/render_gallery.py celtic_knot jobs.json

jobs.json: [[preset name, {setting overrides}, fraction of the animation (or null), output name], ...]
Writes raw/<name>.jpg. Then tools/fit_center.py (if needed) and tools/watermark.py."""
# usage: shoot2.py module jobs.json   jobs: [[preset, overrides, frac_or_null, outname], ...]
import sys, gc, time, json
import os
LAB = os.environ.get("MATART_LAB", os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "matart-lab"))
sys.path.insert(0, os.path.join(LAB, "tests"))
import fakeui
from unittest.mock import MagicMock
sd = MagicMock(); sys.modules["tkinter.simpledialog"] = sd; fakeui.tk.simpledialog = sd
for n_ in ("Button", "Label", "Frame"): setattr(fakeui.tk, n_, lambda *a, **k: MagicMock())
sys.path.insert(0, LAB)
name = sys.argv[1]; jobs = json.load(open(sys.argv[2]))
lc = __import__(name)
lc.run_ui(); env = fakeui.closure_env(); V, collect = env["V"], env["collect"]
fn = {f.__name__: f for f in gc.get_objects() if type(f).__name__ == "function" and f.__name__ == "apply_preset" and f.__module__ == lc.__name__}
for nm, ov, frac, out in jobs:
    try:
        V["pattern"].set(nm)
        try: fn["apply_preset"]()
        except TypeError: fn["apply_preset"](nm)
        if "txt_desc" in env: env["txt_desc"].delete("1.0", "end")
        p = collect(quiet=True)
        p = dict(p, channel="", description="", eq_on=False, subscribe=False, title_on=False, gallery=False,
                 desc_steps_on=False, tbg_on=False, extra_t=0.0, show_end_t=None, intro_on=False, greet_on=False,
                 snow_n=min(60, int(p.get("snow_n", 0) or 0)), gal_end_on=False)
        p.update(ov)
        if frac is None and name == "christmas_lab":
            pl = lc.scene_plan(p); t = pl[0][2] - lc.scene_xfade(p, pl) / 2 - 0.15 if len(pl) > 1 else pl[0][2] - 0.2
        else:
            end = lc.anim_end(p) if hasattr(lc, "anim_end") else float(p["duration"])
            t = end * (frac if frac is not None else 0.985)
        t0 = time.time()
        r = lc.Renderer(p, 1080, 1080, ss=1)
        r.frame(t).convert("RGB").save(os.path.join(os.environ.get("RAW", "raw"), out + ".jpg"), quality=92)
        print("ok", out, round(time.time() - t0, 1), flush=True)
    except Exception as e:
        import traceback; traceback.print_exc(); print("err", nm, repr(e)[:200], flush=True)
