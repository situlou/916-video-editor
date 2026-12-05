---
name: 916-collage-halftone
description: Turns the person in a vertical 9:16 video into a printed paper cutout - halftone dots, a white paper edge, and a shadow - on kraft paper with torn brand-color papers behind, moving like stop motion. Use with /916-collage-halftone or when the person asks for a collage, halftone, paper cutout, magazine cutout, or stop-motion look.
---

# /916-collage-halftone

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Choose the moment: an intro or a strong moment, 2 to 5 seconds. It hides the original background. With no anchor it covers the whole video.
2. Options: `paper` (kraft color, default `#C9A57A`), `ink` (dark print color, default `#1B1B1B`), `accent` (torn paper color: `brand`, default, or a color), `transition` (0 to 1 second).
3. Send `{ "steps": [{ "command": "collage-halftone", "anchor": { "source": "s1", "start": 1.0, "end": 4.0 } }] }`. The first time it takes longer: it checks that a person is visible.
4. If `NO_PERSON` comes back, explain that no person is clearly visible, so nothing was added.
5. Make the preview and look at one frame: the face must be readable. It works best with one person in good light; things in the hands may be cut.
