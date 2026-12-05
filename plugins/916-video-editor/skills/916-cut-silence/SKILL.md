---
name: 916-cut-silence
description: Removes long pauses from a vertical 9:16 video, using word times and volume. Use with /916-cut-silence or when the person asks to cut silences, pauses, or dead air.
---

# /916-cut-silence

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Do not ask anything unless the person named a pause to keep or a different length.
2. Options: `minimum` (shortest pause to cut, default 0.7 s), `margin` (pause left on each side, default 0.12 s), `protect` (pauses to keep: `[{ "source": "s1", "start": 12.0, "end": 14.5 }]`, in original video seconds; use `CLI moment` for preview times).
3. Send `{ "steps": [{ "command": "cut-silence", "options": {} }] }` with only the options the person asked for.
4. Make the preview. Say how many seconds were removed. Report items in `inactive`: their moment was cut.
