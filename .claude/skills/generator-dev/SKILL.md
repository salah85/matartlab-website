---
name: generator-dev
description: Change, test and push the MatArt Lab generator apps (salah85/matart-lab - Python/tkinter math-art video generators). Use for new features, presets, HUDs, texts, music or export changes in any generator, and for rendering a video from a settings JSON.
---

# MatArt Lab generators

The repo's CLAUDE.md is the reference. This is the working loop.

## 1. Find the right file

- Built generators (`string_art`, `christmas_lab`, `fourier_drawing`, `spirograph`, `light_cavity`):
  edit `build/<name>/` sources, run `python3 build/<name>/build_*.py`, then `git diff --stat`: only the
  intended root file may change. `build/base/` is frozen.
- All others: edit the root `<name>.py` directly with small exact replacements.
- Large files: `grep -n` for the setting, the `collect()` dict, `apply_preset`, the Renderer method, then read.

## 2. A new setting touches six places

1. The UI control (plain-language label; tooltip if unclear).
2. The defaults.
3. `collect()` (missing here = the setting silently does nothing).
4. Save/load JSON: old files without the key must still load (use `.get(key, default)`).
5. Presets, only if the owner asked.
6. The renderer, at **every** size (preview 270x480, full 1080x1920 and 1920x1080).

Tell the owner afterwards: which tab/section the control is in, and whether it is on or off by default.

## 3. Test like the owner

```bash
python3 tests/check_generator.py <name>            # every preset, save -> load, contact sheet
python3 tests/check_generator.py <name> --export   # plus a short export with sound
```
Then **open** `tests/out/<name>_presets.jpg` and `<name>_export.jpg` and look. Also render the exact
case you changed in both formats, at preview size and full size, using `tests/fakeui.py` (fake tkinter) and
the generator's Renderer, and look at those pictures. Known trap: `load_font_path` has an 8 px minimum,
so small preview text overflows; use `_load_font_path_cached(path, size, bold)`.

## 4. Rendering a video from the owner's JSON

Load the JSON with the app's own load function (through fakeui), call `render_video` with the output path,
`ffprobe` the result (duration, video + audio), make a contact sheet of 6-9 frames, look at it, then send
the MP4. If he asks for corrections (titles, fonts, colours), change only those keys.

## 5. Push

`git add` only the files you meant to change; a clear commit message; push to `main`. Report: commit id,
what changed, where the new control is, default on/off, and anything not tested.

## Lessons from earlier work

- Overlays drawn through a soft clip edge leave seams: draw them on a separate layer and composite once.
- When placing HUDs/labels, place them relative to the real title layout, clamp them on screen, and test
  the extreme slider values.
- The animation needs room: don't shrink it to fit new UI elements without asking.
- Gallery popups must fit the screen (scrollable or scaled) at small window sizes.
