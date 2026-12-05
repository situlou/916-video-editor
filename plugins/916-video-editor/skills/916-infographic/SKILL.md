---
name: 916-infographic
description: Adds a drawn infographic to a moment of a vertical 9:16 video - counter, list, comparison, bars, cards, chat, or speech bubble - using only data the person gave or said. Use with /916-infographic or when the person asks for a graphic, chart, number, list, or comparison on screen.
---

# /916-infographic

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Find the moment with `CLI moment` or `CLI words`. The graphic starts there.
2. Choose the template that fits what is said:
   - `counter`: one number. Data `{ "value": 3000, "label": "clientes", "prefix": "", "suffix": "+" }`.
   - `list`: 2 to 5 points. `{ "title": "...", "items": ["...", "..."] }`.
   - `comparison`: two things, one above the other. `{ "title": "...", "top": { "label": "...", "value": 3000 }, "bottom": { "label": "...", "value": 2000 } }`. `value` may be a number or short text.
   - `bar`: 2 to 5 bars. `{ "title": "...", "bars": [{ "label": "...", "value": 10 }], "suffix": "%" }`.
   - `cards`: 1 to 3 cards. `{ "cards": [{ "title": "...", "text": "..." }] }`.
   - `chat`: 1 to 5 messages. `{ "messages": [{ "from": "them", "text": "..." }, { "from": "me", "text": "..." }] }`.
   - `bubble`: one short phrase. `{ "text": "...", "kind": "speech" }` or `"thought"`.
3. **Never invent data.** Use only numbers and words the person said in the video or in the chat. If a number's meaning is unclear, ask. If there is no data, send `"missing": { "ask": "<the question, in the person's language>" }` instead of `data`: the preview shows the question, and the final video leaves the graphic out. Tell the person.
4. To make each part appear when it is said, send `revealWordIds`: one word id per list item, card, message, or bar (or top and bottom for comparison), in order. Start the graphic at the first word.
5. Options: `template`, `data`, `revealWordIds`, `duration` (1.5 to 10, default 4), `position` (`bottom` on the chest above the captions, default; `top` above the head; `middle` over the face, only if asked). Numbers use `"locale": "es-ES"` by default inside `data`; use the person's language.
6. Send `{ "steps": [{ "command": "infographic", "anchor": { "source": "s1", "start": 10.3, "end": 13.5 }, "options": { ... } }] }`.
7. Make the preview and look at one frame while the graphic shows. If it covers the face or another graphic, change `position`.
8. A style adds at most 8 graphics per minute. The person's requests may pass that.
