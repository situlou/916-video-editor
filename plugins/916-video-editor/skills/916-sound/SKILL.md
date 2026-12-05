---
name: 916-sound
description: Adds a sound effect at a moment of a vertical 9:16 video - appear, whoosh, hit, notice, or key. Use with /916-sound or when the person asks for a sound effect.
---

# /916-sound

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Find the moment: a time from the last preview (use `CLI moment`) or a word from `CLI words`.
2. Pick the sound: `appear` (something shows up), `whoosh` (movement or change), `hit` (strong point), `notice` (attention), `key` (typing or a small detail). If the person names a sound that is not in this list, offer the closest one.
3. `volume` is 0.05 to 1 (default 0.35). Louder only if the person asks.
4. Send `{ "steps": [{ "command": "sound", "anchor": { "source": "s1", "start": 5.7, "end": 6.0 }, "options": { "sound": "whoosh" } }] }`.
5. A style adds at most 3 sounds per minute. The person's requests may pass that.
