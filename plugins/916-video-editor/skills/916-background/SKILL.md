---
name: 916-background
description: Cuts the person out and puts a new background behind them in a vertical 9:16 video: a brand color, another color, a photo, or a video. Use with /916-background or when the person asks to change, replace, or remove the background.
---

# /916-background

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Ask for the background: a photo, a video, or a color. If they have none, offer a brand color (`brand`).
2. Options: `color` (`brand`, default, or a color like `#1565FF`), or `file` (full path to a photo or video; a copy is kept in the project), `blur` (0 to 40), `transition` (0 to 1 second).
3. It can cover a moment (anchor) or the whole video (no anchor). Send `{ "steps": [{ "command": "background", "options": { "color": "brand" } }] }`. The first time it takes longer: it checks that a person is visible.
4. If `NO_PERSON` comes back, explain that no person is clearly visible, so nothing was added.
5. Make the preview and look at 2 frames. Edges are soft, not perfect, and things in the hands may be cut; say so if it shows. It works best with one person, still, in good light.
