---
name: video-editing
description: Edit raw camera footage, stock clips, voiceover and music into a finished video and Shorts with ffmpeg and Python. Use when cutting or assembling real footage, placing clips on a voice track, adding music, subtitles, or making vertical Shorts from a long video.
---

# Video editing

Tools: ffmpeg/ffprobe, Python (numpy, PIL), whisper if installed (`pip install openai-whisper` or
`faster-whisper`), Blender only if asked. Everything is done with scripts so the edit can be redone.

## 0. Where things live

- Raw footage stays on the owner's disk (Windows PC, `G:\`). Never copy it into git.
- Per video, a project folder (in the channel repo, e.g. `videos/07-name/` or `projects/<name>/`) holds only
  small files: `edit.json`, scripts, `script.txt`, `SOURCES.md`, `licences.md`, subtitles.
- Working files (`proxies/`, `sheets/`, `out/`) go next to the footage or in a folder listed in `.gitignore`.
- If the footage isn't reachable from this session, say so and ask the owner to attach the clips or open
  the session in Claude Desktop on the PC with the footage.

## 1. Inventory

For every clip: `ffprobe -v error -show_entries format=duration:stream=codec_type,width,height,r_frame_rate
-of json clip.mp4`. Write `inventory.csv`: file, duration, resolution, fps, has audio, shooting time
(`creation_time` tag). Sort by shooting time: that is usually the story order of a build video.

## 2. Proxies and contact sheets

- Proxies for fast work: `ffmpeg -i in.mp4 -vf scale=-2:540 -c:v libx264 -preset veryfast -crf 28
  -c:a aac -b:a 96k proxies/name.mp4`.
- A contact sheet per clip (one frame every N seconds, timestamps written on each tile):
  `ffmpeg -i proxy.mp4 -vf "fps=1/5,scale=320:-2,drawtext=text='%{pts\:hms}':x=6:y=6:fontcolor=white:box=1:boxcolor=black@0.5,tile=6x5" sheets/name_%02d.jpg`.
- Look at the sheets yourself: find the good moments, shaky or out-of-focus parts, duplicates.

## 3. Transcript (clips with speech)

Run whisper on the audio (`ffmpeg -i clip -ac 1 -ar 16000 clip.wav`) and keep word timestamps.
Mark retakes (the same sentence said twice: keep the last good one), long pauses (> 0.7 s) and filler.

## 4. Edit plan before cutting

Write `edit.json`, the single source of truth:
```json
{"fps": 30, "size": [1920, 1080],
 "clips": [{"src": "G:/footage/C0012.MP4", "in": 12.4, "out": 18.9, "speed": 1, "note": "first layer"}],
 "voice": "voice.wav", "music": "music.wav", "titles": [{"t": 2.0, "dur": 3, "text": "..."}]}
```
Show the owner the plan as a short list (scene, clip, seconds, why) together with a contact sheet of the
chosen shots. Ask before the long render if the plan is a big guess.

Editing rules of thumb:
- Hook in the first 3-5 seconds: the finished object or the most surprising moment first, then "how".
- Shots 2-6 s; long processes (printing, glue drying, sanding) become speed-ramps (4x-32x) or time-lapses.
- Cut on action; keep 6-12 frames of handles; no jump cuts inside one camera position without a reason.
- Real sound under the voice at -20 to -28 dB; music ducked under voice (see 6).

## 5. Assembling to a voice track (explainers, narrated builds)

1. Split the voice into sentences (silence detection: `silencedetect=n=-35dB:d=0.35`) or use whisper
   word times. Give each sentence a start/end.
2. Each sentence gets visuals: a clip, an animation or a still. A clip that is shorter than its sentence is
   slowed (max 0.5x) or followed by a second clip; longer clips are trimmed from the most active part.
3. Keep a list of which stock clip is used where in `licences.md` (source URL, author, licence:
   Pexels licence = free, no attribution needed, but log it anyway).

## 6. Rendering

- Cut each segment with re-encoding, never `-c copy` for cuts that aren't on keyframes:
  `ffmpeg -ss IN -to OUT -i src -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30" -c:v libx264 -preset veryfast -crf 18 -an seg_01.mp4`.
- Join with the concat demuxer (all segments same size, fps, codec).
- Audio: voice + music with ducking and YouTube loudness (tested):
  ```bash
  ffmpeg -i music.wav -i voice.wav -filter_complex \
    "[1:a]asplit=2[sc][v];[0:a][sc]sidechaincompress=threshold=0.05:ratio=8:attack=20:release=400[duck];[duck][v]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
    -map "[a]" mix.wav
  ```
  Lower the music first (`volume=0.5`) if it still competes with the voice.
- Subtitles: `.srt` from the voice timings; upload it separately (better than burned in), burn in only
  for Shorts if asked.
- Final: H.264 `-preset veryfast` (slower only if the owner asks for best quality), AAC 192k,
  `-movflags +faststart`.

## 7. Shorts (9:16, 1080x1920, under 60 s unless asked)

- Pick 15-45 s moments that work without context; start with the result or the question.
- Crop: centre on the action (track the subject's x position per shot from the contact sheet) or put the
  16:9 shot in the middle with a blurred copy behind it.
- Big captions in the middle third, safe from the UI at the bottom 20 % and right edge.

## 8. Check before "done"

- `ffprobe` the export: duration, video + audio streams, size.
- A contact sheet of the final video (one frame every 10 s): no black frames, no wrong crops, titles readable.
- Listen to the start, a middle part and the end (or check levels with `ebur128`): voice clear, music
  not louder than the voice, no clicks at cuts.
- Tell the owner the file, the length, and anything you were unsure about.
