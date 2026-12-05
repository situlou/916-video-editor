---
name: 916-logo
description: Shows the brand logo in a vertical 9:16 video, anywhere the person asks (a corner, a side, the center, any point, or full screen), at the start, the end, or a given moment. Use with /916-logo or when the person asks to add their logo or brand.
---

# /916-logo

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Run `CLI brand get`. If there is no brand, run `/916-brand` steps first.
2. If the brand has no logo, the brand name is shown as text. Say so.
3. Options:
   - `position`: where the person asks. Named spots: `top-left`, `top`, `top-right`, `left`, `center`, `right`, `bottom-left`, `bottom`, `bottom-right` (default `top-right`), or `full` (big, over a darker video). For any other place, send a point: `{ "x": 0.5, "y": 0.3 }`, from 0 to 1, where 0,0 is the top left and the point is the logo's center ("a bit lower on the left" → about `{ "x": 0.2, "y": 0.6 }`). The logo always stays whole on screen.
   - `size`: width in pixels of 1080, 80 to 900 (default 220; full screen 640). "Bigger" → about 320; "small" → about 150.
   - `when` (`start`, `end`, or `time` with an anchor), `duration` (0.5 to 10, default 2).
4. Send `{ "steps": [{ "command": "logo", "options": { "position": "full", "when": "end" } }] }`.
5. Look at one frame where the logo shows: it must not cover the face or the captions. If it does, move it and say where.
