---
name: 916-style-mystery
description: Edits a whole vertical 9:16 video in one go with mystery editing: pauses cut, the person in color over a black and white background, karaoke captions, tense sounds, and a slow-motion reveal, in the brand colors. Use with /916-style-mystery or when the person asks for a mystery, suspense, story, or dramatic edit of their TikTok, Reels, or Shorts video.
---

# /916-style-mystery

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

This command edits the whole video. It is one change: `/916-undo` removes it all, and another style replaces it. Effects the person added on their own stay.

1. Run `CLI brand get`. If there is no brand, or it has fewer than 3 colors, do the `/916-brand` steps first. Every style needs it.
2. Run `CLI style list` and read the `mystery` entry: `whole` is added by the engine; `moments` are yours to choose; `guide` says how this style feels.
3. Read the words with `CLI words`. The engine cuts pauses and adds karaoke captions and color pop (the person in color, the background black and white) to the whole video. Choose moments for `sound` (up to 3 per minute; the style uses the `mystery` sound) at the hook and just before a reveal, and `slow-motion` (up to 1 per minute, 1 to 2 seconds) on the reveal. A sound inside a cut pause is left out: put it at the edge of the next word.
4. Never invent data. If a graphic needs a number the person did not say, ask, or leave that graphic out.
5. If the person asked for something specific (for example "captions in pop" or "black and white"), put it in `options`: `{ "captions": { "mode": "pop" } }`. Their request wins over the style.
6. Write a JSON file: `{ "style": "mystery", "steps": [{ "command": "...", "anchor": { "source": "s1", "start": 1.2, "end": 2.0 }, "options": {} }], "options": {} }`. Run `CLI style apply --project "<dir>" --input <file>`. If `STYLE_LIMIT` or `NOT_IN_STYLE` comes back, remove those moments and try again.
7. Make the preview and check up to 6 frames: captions readable, graphics not over the face, the person cut cleanly. Fix clear mistakes with `replaces`.
8. Give the preview and say in 2 or 3 lines what the style did.
