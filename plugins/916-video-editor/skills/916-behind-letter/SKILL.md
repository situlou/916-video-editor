---
name: 916-behind-letter
description: Puts big words behind the person in a vertical 9:16 video - the words said at that moment appear large above the head, with the head in front of them. Use with /916-behind-letter or when the person asks for text behind them, behind-the-head text, or big words behind the speaker.
---

# /916-behind-letter

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Find the moment with `CLI moment` or `CLI words`. Use 1 to 3 key words: big letters need room. If the person named the words, use theirs.
2. Options: `text` (1 to 3 words; if left out, the words said in the moment), `duration` (0.8 to 4 seconds), `color` (`brand`, default, or `white`).
3. Send `{ "steps": [{ "command": "behind-letter", "anchor": { "source": "s1", "start": 3.75, "end": 4.1 }, "options": { "text": "Hola" } }] }`. The first time it takes longer: it checks that a person is visible.
4. If `NO_PERSON` comes back, explain that no person is clearly visible at that moment, so the text cannot go behind them. Nothing was added. Offer another moment or captions.
5. Make the preview and look at one frame: the head should cover the lower part of the letters, and the words should be readable. Edges are soft, not perfect; say so if the person asks.
