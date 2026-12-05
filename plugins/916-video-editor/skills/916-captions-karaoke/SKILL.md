---
name: 916-captions-karaoke
description: Adds karaoke captions to a vertical 9:16 video: a group of words shows and each word fills with the brand color when it is said. Use with /916-captions-karaoke or when the person asks for karaoke captions, or for captions or subtitles without naming a type.
---

# /916-captions-karaoke

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

This type: a group of up to 3 words shows, and each word fills with the brand color when it is said. Good for explanations. The other type is `/916-captions-pop`. A video has one set of captions: if it already has captions, change them with `replaces` instead of adding more.

1. Read the words with `CLI words`. Each word has an `id`.
2. Choose 1 or 2 important words per sentence to make a little bigger: names, numbers, and key ideas. If the person named words, use theirs.
3. If a word looks wrong (a name or brand), ask once. Put fixes in `corrections` as `{ "w12": "Grunning" }`. Never change what the person said in meaning.
4. Options: `maxWords` (1 to 5, default 3; a group also stops at 18 letters), `highlightWordIds`, `corrections`, `position` (`bottom` or `middle`), `upper` (capital letters, default true).
5. Send `{ "steps": [{ "command": "captions", "options": { "mode": "karaoke" } }] }` with the options you chose. To switch type, send `{ "replaces": "<captions id>", "options": { "mode": "..." } }`.
6. Make the preview and check 2 frames: text is readable and not over the face.
