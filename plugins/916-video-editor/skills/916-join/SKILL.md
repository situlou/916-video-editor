---
name: 916-join
description: Joins two or more videos into one vertical 9:16 video, in an order the person confirms. Use with /916-join or when the person asks to join, combine, or put videos together for TikTok, Reels, or Shorts.
---

# /916-join

Read `engine/GUIDE.md` in the plugin folder (two levels above this command's base directory). It works only on the person's own Windows PC or Mac: do its step 0 first and follow it.

1. List the videos with their file names and lengths. Ask the person to confirm the order. Do not guess it.
2. For a new project, run `CLI project new "<first>" "<second>" ... --name "<name>"`. For an existing project, add videos with `CLI project add "<video>" --project "<dir>"`; new ids continue the numbering (`s2`, `s3`...).
3. Send one step: `{ "steps": [{ "command": "join", "options": { "sources": ["s1", "s2"] } }] }`. The list is the confirmed order. Every id must exist.
4. If a video is not vertical, the center is kept. Look at one frame; if the person is cut off, say so.
5. Make the preview and report the total length.
