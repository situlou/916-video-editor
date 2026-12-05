---
name: 916-color-pop
description: Keeps the person in color and turns the background black and white in a vertical 9:16 video, for a key sentence or the whole video. Use with /916-color-pop or when the person asks for color pop, color splash, or 'me in color and the background in black and white'.
---

# /916-color-pop

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Choose the moment: a key sentence or a turn in the story, 2 to 6 seconds. With no anchor it covers the whole video.
2. Options: `transition` (0 to 1 second of soft start and end, default 0.35).
3. Send `{ "steps": [{ "command": "color-pop", "anchor": { "source": "s1", "start": 4.8, "end": 8.1 } }] }`. The first time it takes longer: it checks that a person is visible.
4. If `NO_PERSON` comes back, explain that no person is clearly visible there, so nothing was added. Offer another moment.
5. Make the preview and look at one frame. Things the person holds may turn gray or half gray; say so if it shows.
