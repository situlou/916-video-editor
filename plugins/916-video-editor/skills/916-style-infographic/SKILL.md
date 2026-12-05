---
name: 916-style-infographic
description: Edits a whole vertical 9:16 video in one go with explained-with-pictures editing: pauses cut, captions, infographics, flat objects, and sounds, in the brand colors. Use with /916-style-infographic or when the person asks for an educational or explainer edit with graphics of their TikTok, Reels, or Shorts video.
---

# /916-style-infographic

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

This command edits the whole video. It is one change: `/916-undo` removes it all, and another style replaces it. Effects the person added on their own stay.

1. Run `CLI brand get`. If there is no brand, or it has fewer than 3 colors, do the `/916-brand` steps first. Every style needs it.
2. Run `CLI style list` and read the `infographic` entry: `whole` is added by the engine; `moments` are yours to choose; `guide` says how this style feels.
3. Read the words with `CLI words`. Choose moments for `infographic` (up to 4 per minute; data only from what the person said; see `/916-infographic` for templates; use `revealWordIds` so each part appears when it is said), `object` (up to 2 per minute; library name or your SVG; see `/916-object`), and `sound` (up to 3 per minute).
4. Never invent data. If a graphic needs a number the person did not say, ask, or leave that graphic out.
5. If the person asked for something specific (for example "captions in pop" or "black and white"), put it in `options`: `{ "captions": { "mode": "pop" } }`. Their request wins over the style.
6. Write a JSON file: `{ "style": "infographic", "steps": [{ "command": "...", "anchor": { "source": "s1", "start": 1.2, "end": 2.0 }, "options": {} }], "options": {} }`. Run `CLI style apply --project "<dir>" --input <file>`. If `STYLE_LIMIT` or `NOT_IN_STYLE` comes back, remove those moments and try again.
7. Make the preview and check up to 6 frames: captions readable, graphics not over the face, logo at the end. Fix clear mistakes with `replaces`.
8. Give the preview and say in 2 or 3 lines what the style did.
