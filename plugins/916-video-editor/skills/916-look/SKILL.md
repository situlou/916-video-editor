---
name: 916-look
description: Changes the color look of a vertical 9:16 video - warm, cold, film, black and white, vintage, or vivid - with optional film grain. Use with /916-look or when the person asks for a color, filter, mood, or grain.
---

# /916-look

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Options: `look` (`warm`, `cold`, `film`, `black-white`, `vintage`, `vivid`, or `none` for grain only), `strength` (0 to 1, default 1), `grain` (0 to 2, default 0), `vignette` (0 to 1: dark edges, default 0).
2. Without a moment it covers the whole video. For one moment, send an `anchor`.
3. Send `{ "steps": [{ "command": "look", "options": { "look": "warm" } }] }`.
4. To change the look, use `replaces` with the existing look id instead of adding a second one.
