---
name: 916-zoom
description: Zooms in on a moment of a vertical 9:16 video and back out. Use with /916-zoom or when the person asks to zoom, get closer, or punch in.
---

# /916-zoom

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Find the moment (start and end) with `CLI moment` or `CLI words`.
2. Options: `amount` (1.05 to 2, default 1.25), `speed` (seconds to reach it, default 0.45; "fast" is 0.15, "slow" is 1), `center` (`{ "x": 0.5, "y": 0.4 }`, from 0 to 1; look at a frame if the face is not centered), `return` (false keeps the zoom until the end of the moment and then cuts back).
3. Send `{ "steps": [{ "command": "zoom", "anchor": { "source": "s1", "start": 7.8, "end": 10.5 }, "options": {} }] }`.
4. Two zooms may not overlap. If `ZOOM_OVERLAP` comes back, change the existing zoom with `replaces`.
