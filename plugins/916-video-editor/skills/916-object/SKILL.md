---
name: 916-object
description: Shows a flat drawn object in the brand colors (like glasses, a phone, a coin, or a house) that pops in at a moment of a vertical 9:16 video, centered or on the person's hand. Use with /916-object or when the person asks to show, draw, or pop up a thing that is mentioned.
---

# /916-object

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. Find the moment where the thing is said, with `CLI words`.
2. **Library first.** If one fits, use `"name"`: book, car, clock, coin, cup, glasses, heart, house, laptop, phone, star.
3. Otherwise, write a new flat SVG yourself and save it as a file in the project folder. Use only shapes (`svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, gradients). No text, images, scripts, styles, or links. Use a `viewBox` of `0 0 200 200`, simple shapes, and colors as `#RRGGBB`: they are changed to the brand colors, so use one dark, one middle, and one light tone, plus white for shines. Send it as `"svgFile": "<path>"`. A drawing with anything else is refused.
4. Position: look at the frames of that moment. If the person holds out an open hand, as if showing something, use `hand`: the object sits on the palm and follows it. Otherwise use `center` (default: centered left to right, at chest height). If a graphic already uses the chest at that moment, use `top` (centered above the head, size about 260). Others: `top`, `top-left`, `top-right`, `left`, `right`, `middle` (covers the face; only if asked). If `HAND_NOT_FOUND` comes back, use `center` and say why.
5. Options: `name` or `svgFile`, `position`, `size` (160 to 700; default 380, or 260 on a hand), `duration` (0.8 to 8, default 2), `colors` (`brand`, default, or `original` only if the person asks for real colors).
6. Send `{ "steps": [{ "command": "object", "anchor": { "source": "s1", "start": 11.4, "end": 12.0 }, "options": { "name": "glasses" } }] }`.
7. Make the preview and look at one frame. If the object is not recognizable, change the drawing with `replaces`. After 3 tries, stop and offer an infographic (`/916-infographic`) instead.
8. A style adds at most 3 objects per minute. The person's requests may pass that.
