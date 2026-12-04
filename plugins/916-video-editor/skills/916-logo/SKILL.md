---
name: 916-logo
description: Shows the brand logo in a vertical 9:16 video, in a corner or full screen, at the start, the end, or a given moment. Use with /916-logo or when the person asks to add their logo or brand.
---

# /916-logo

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory) and follow it.

1. Run `CLI brand get`. If there is no brand, run `/916-brand` steps first.
2. If the brand has no logo, the brand name is shown as text. Say so.
3. Options: `position` (`top-right`, `top-left`, `bottom-right`, `bottom-left`, or `full`), `when` (`start`, `end`, or `time` with an anchor), `duration` (0.5 to 10, default 2).
4. Send `{ "steps": [{ "command": "logo", "options": { "position": "full", "when": "end" } }] }`.
