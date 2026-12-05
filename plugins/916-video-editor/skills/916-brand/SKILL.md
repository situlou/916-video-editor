---
name: 916-brand
description: Saves or changes the brand for 9:16 videos - brand name, logo, and at least 3 colors. Use with /916-brand or when the person asks to set or change their video brand, logo, or colors.
---

# /916-brand

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first for how to call `CLI`, and do its step 1 first.

1. Run `CLI brand get` and show what is saved, if anything.
2. Ask only for what is missing: brand name, logo file (PNG, JPG, or WEBP), and at least 3 colors. A TTF or OTF font is optional.
3. The person may describe colors in words. Offer HEX values and confirm them.
4. If they have no logo, save `null`. The sales style will show the brand name as text.
5. Write a JSON file with `name`, `logo`, `colors`, and optional `font`. Run `CLI brand set --input <file>`.
6. Say what was saved. Projects that already exist keep their earlier brand.
