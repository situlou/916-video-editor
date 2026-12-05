---
name: 916-price-pop
description: Shows a price tag in a vertical 9:16 video: the old price struck through, the new price rolling into place, and a discount stamp, in the brand colors. Use with /916-price-pop or when the person asks for a price tag, a discount, an offer, or a sale price on screen.
---

# /916-price-pop

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Find the prices. If the person wrote them, use them as written. If not, read `CLI words` and look for prices ("cuesta", "vale", "antes", "ahora", "precio", "descuento", "$").
2. Never invent a price. If one is not clear, ask. If the person wants a draft first, send `"missing": { "ask": "<which price, in their language>" }`: the preview shows a box asking for it, and export leaves it out.
3. One step per product. Options: `product` (up to 28 letters), `now` (as written in their country: `$59.900`, `S/ 120`), `before` (optional), `discount` (optional; worked out from the two prices if left out), `note` (optional, up to 22 letters: "Solo hoy"), `side` (`left`, default, or `right`), `duration` (2.5 to 6 seconds, default 3.5).
4. The moment starts 0.2 seconds before the product or price is said. Send `{ "steps": [{ "command": "price-pop", "anchor": { "source": "s1", "start": 3.1, "end": 3.6 }, "options": { "product": "Lentes", "before": "$89.900", "now": "$59.900" } }] }`.
5. Make the preview and look at one frame after the stamp lands (1.5 seconds in): the tag must not cover the face or the product. If it does, change `side`.
