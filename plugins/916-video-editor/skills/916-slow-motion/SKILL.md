---
name: 916-slow-motion
description: Slows down one moment of a vertical 9:16 video, with slowed or muted sound. Use with /916-slow-motion or when the person asks for slow motion or to slow a moment down.
---

# /916-slow-motion

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Find the start and end with `CLI moment` (for example "at 2:50" means the last preview). If only one time is given, slow 1.5 seconds from it.
2. Options: `speed` (0.2 to 0.9, default 0.5; "very slow" is 0.3), `audio` (`slow` keeps the voice at the same pitch, default; `silent` mutes it).
3. Send `{ "steps": [{ "command": "slow-motion", "anchor": { "source": "s1", "start": 18.4, "end": 19.6 }, "options": {} }] }`.
4. Two slow motions may not overlap. If `SLOW_OVERLAP` comes back, change the existing one with `replaces`.
5. Captions, sounds, and graphics move with their words. Say the new length of the video.
