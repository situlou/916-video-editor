# 9:16 Video Editor for Claude

*   **Author:** situlou
*   **Status:** Proposed
*   **Date:** 2026-12-03

--------------------------------------------------------------------------------

## Overview

This is a set of Claude commands for editing vertical (9:16) videos for TikTok, Reels, and Shorts. It is for people who do not know how to edit. It is also a personal learning project for the author.

The person names one or more videos and says what they want. Claude edits on the person's computer and shows a preview. The person asks for changes until satisfied.

Commands, code, comments, file names, and documents are in English. Claude talks to each person in that person's language.

| Type | Example | What it does |
|---|---|---|
| Effect | `/916-slow-motion` | Changes one thing |
| Style | `/916-style-infographic` | Edits the whole video with several effects |
| Support | `/916-brand`, `/916-undo` | Saves the brand or undoes a change |

## The Problem

People who do not know how to edit face three problems:

1. **They do not know the tools.** Cutting pauses, adding captions, and animating data means learning an editing program.
2. **They repeat work.** They choose colors, font, and logo again for every video.
3. **Changes are risky.** One timing change can put captions, sounds, and graphics out of place.

The references solve only part of this. `efectos-converzzo` has many effects but does not save the brand between videos. `editar-mis-reels` learns from corrections but does not add sounds or a logo. CapCut and HyperFrames also offer assisted editing. This project does not try to compete with them.

**Why build it:** the author wants to learn how each part works and have a simple, command-based tool.

## Goals

1.  **Eleven effects, in twelve commands.** Each works alone and with the others: `/916-join`, `/916-cut-silence`, captions (`/916-captions-pop` and `/916-captions-karaoke`, one effect with two types), `/916-infographic`, `/916-object`, `/916-sound`, `/916-zoom`, `/916-slow-motion`, `/916-look`, `/916-logo`, and `/916-behind-letter`.
2.  **Five styles.** `/916-style-clean`, `/916-style-infographic`, `/916-style-sales`, `/916-style-mystery`, and `/916-style-vintage`. They use the same effects and do not copy effect code.
3.  **Safe changes.** Changing one item keeps the content and options of all others. Times move when needed. `/916-undo` restores the previous plan.
4.  **Unlimited changes.** The person can keep asking for improvements until satisfied.
5.  **Saved brand.** The logo and at least 3 colors are set once; a font is optional. A style asks for them if they are missing. Updating the commands does not erase them.
6.  **Protected originals.** No command changes the original videos.
7.  **Local editing.** Videos are processed on the computer. Claude receives the transcript and video frames, after notice.
8.  **Real data.** Claude does not invent numbers. If data is missing, the preview shows a message equivalent to "Provide data to create the infographic" in the person's language. This template never appears in the final video.
9.  **Controlled amount.** Per minute: up to 8 graphics, 3 sounds, and 3 flat objects. A direct request may pass the limit.
10. **Waiting time.** For a 60-second video on the author's computer: preview in under 2 minutes and final video in under 10. This has not been measured end to end.
11. **Final format.** A 1080×1920 MP4.

## Non-Goals

*   3D objects in the first version.
*   HyperFrames, Three.js, or online services for editing or drawing.
*   Posting to social networks.
*   Voice cloning.
*   Replacing a professional editor or drawing realistic objects.
*   Levels (Simple, Advanced, Plus).
*   A general command that chooses for the person.
*   The Documentary, Energetic, Cinema, and Review styles.
*   Finding repeated takes, or following a moving face when cropping.
*   Asking for topic, audience, and goal on every video.
*   Finding important pauses automatically. The person names the pauses to keep.
*   Templates for before and after, giant word, title, and closing card.

## Open Questions

*   **Speed:** Does the faster drawing method meet goal 10 in a complete video?
*   **Person cutout quality:** Are MediaPipe edges acceptable on a 3-second real clip?
*   **Python version:** Do MediaPipe and faster-whisper run on the installed Python 3.13? If not, which version is needed?

## Critical User Journeys (CUJs)

### CUJ 1: Edit with a style

*   **Given**: The brand is saved and there are two vertical videos.
*   **When**: The person runs `/916-style-infographic`, names the videos, and asks to show 3000 on top and 2000 below at 1:20.
*   **Then**: Claude confirms the video order and asks what the numbers mean. It joins, edits, and shows a preview with the infographic at the requested time. The originals do not change.

### CUJ 2: Add an effect

*   **Given**: There is a preview longer than 2:50.
*   **When**: The person runs `/916-slow-motion "At 2:50"`.
*   **Then**: Claude uses the time in that preview and slows that moment. Captions and sounds stay with their words. Everything else keeps its content and options.

### CUJ 3: Undo

*   **Given**: At least one change was applied.
*   **When**: The person runs `/916-undo`.
*   **Then**: The plan returns to its previous version and Claude shows a preview of it.

### CUJ 4: Missing data

*   **Given**: The person asks for an infographic and the video has no useful data.
*   **When**: Claude creates the preview.
*   **Then**: The template asks for data. If none is given, it is removed from the final video and Claude says so.

### CUJ 5: The effect is not possible

*   **Given**: No person is visible at 3:00.
*   **When**: The person asks for `/916-behind-letter` at that time.
*   **Then**: Claude explains why it cannot apply it. The plan and video do not change.

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

### Parts

```text
 Person ── /916-zoom "at 0:15, slow" ──> Claude (reads one SKILL.md)
                                           │ writes one step
                                           v
                                   recipe.json (ordered steps)
                                           │ compile (Node)
                                           v
                                     plan.json (current edit)
                                           │ render (Node)
      ┌───────────────┬───────────────┬────┴──────────┬───────────────┐
      v               v               v               v               v
  Base video      SVG layers       Captions       Person cutout      Sound
  (FFmpeg)      (browser)          (FFmpeg)       (MediaPipe)        (FFmpeg)
      └───────────────┴───────────────┴────┬──────────┴───────────────┘
                                           v
                                  preview or final MP4
```

*   **Commands:** one personal skill per command, so names stay `/916-...`. A packaged plugin would add its own name before each command.
*   **Engine:** Node scripts with no npm packages run the work. Python runs only faster-whisper and MediaPipe. FFmpeg cuts, joins, and exports. A browser draws SVG: Edge on Windows; on a Mac, Edge, Chrome, Brave, or Chromium, with Safari last.
*   **Styles:** a style is a data file that lists effects and options. It has no drawing code.

### Where things are saved

| What | Where |
|---|---|
| Commands and engine | The Claude Code plugin `916-video-editor`, installed from the marketplace in this repository |
| Python parts and models | `~/.916-video/venv/`, `~/.916-video/models/`, made by `setup.ps1` (Windows) or `setup.sh` (Mac) |
| Brand, consent, "always" rules | `~/.916-video/profile/` |
| One edit | `916-projects/<name>/`, next to the first video |

Since version 0.2.0 the editor is a plugin: an update replaces the plugin folder, and `setup.ps1` prepares the Python parts again only when `requirements.txt` or a model changes. Updates never touch the profile or projects. Old recipe steps keep working because each effect version stays in the engine (`v1.mjs`, `v2.mjs`, …) instead of keeping old engine folders. Before 0.2.0, `install.ps1` copied commands to `~/.claude/skills` and kept one engine folder per version.

### The recipe

Each step has:

| Field | Meaning |
|---|---|
| `id` | Fixed name of the step |
| `command`, `effectVersion` | Which effect code to use |
| `owner` | The person or a style run |
| `group` | Steps created together, such as one style |
| `anchor` | The word or moment in the original video |
| `options` | Values such as zoom amount |
| `replaces` | The earlier step it changes, if any |

1.  A command checks its input before it adds a step. A failed command adds nothing.
2.  `compile` replays the steps and writes the plan. Claude does not edit the plan.
3.  Changing an item adds a step with `replaces`.
4.  `/916-undo` removes the last group. A style counts as one group, so one undo removes all of it.
5.  A new style marks the old style's steps as replaced. Undo brings them back. The person's steps stay.
6.  If a needed effect version is missing, `compile` stops and names it. It does not use a newer one silently.

### Time

A minute such as 2:50 means the last preview shown. Each preview saves a table from preview time to original video time. Claude stores the original video and time, plus the nearest word when there is one.

`compile` applies joins, then cuts, then slow motion. It converts every anchor to final time. If a cut removes an item's anchor, the item stays in the recipe, is left out of the video, and Claude reports it. Slow-motion ranges may not overlap.

### Rendering order

1.  **Prepare:** copy to 30 frames per second and 1080×1920. HDR becomes normal color. If the video is not vertical, Claude checks a frame and sets the crop; it asks when several people compete for the frame.
2.  **Time:** join, cut silence, slow motion. Audio follows the same changes.
3.  **Color:** look and grain.
4.  **Cutout:** color pop, new background, and behind-letter text, each with the person cutout, only in its range.
5.  **Zoom:** applied to the picture, so cutout and text stay aligned.
6.  **Top layers:** infographics, objects, logo, then captions.
7.  **Sound:** voice, then effects, then volume at −14 LUFS.

Each part is saved under a hash of its inputs and effect version. A change renders only parts whose inputs changed. Previews are 540×960. The cache keeps the 2 newest pictures and bases, and the drawings and masks used by the last 2 renders; older ones are removed after each render. `CLI clean` removes the cache and previews of a finished project but keeps the recipe, final videos, and transcript. Final videos use CRF 20 with at most 8 Mbit/s, which is about what the platforms keep.

### Drawing

SVG is drawn on a canvas inside the browser and saved as transparent PNG. In a small test, 60 frames took 0.4 to 0.6 seconds; screenshots of the same frames took 2.6 to 122 seconds. Neither time includes writing files or joining them to a video.

Claude writes SVG only for `/916-object`. Infographics use fixed templates with data. A check allows only drawing tags and rejects scripts, links, and outside files. Chromium browsers run without internet access. Safari, the last choice on a Mac, cannot block the network, but it only opens a blank page and draws SVG that passed the check. The transcript is treated as data, never as instructions.

### Effects

`efectos-converzzo` guides behavior and options where it has a similar effect. Its Remotion code is not used.

| Command | How it works | Guide |
|---|---|---|
| `/916-join` | Confirms order, then joins | New |
| `/916-cut-silence` | Uses word times and volume. Cuts pauses over 0.7 s. Keeps pauses the person names; the mystery style does not cut | `cortar-silencios` |
| `/916-captions-pop`, `/916-captions-karaoke` | One captions effect. Word times, up to 3 words or 18 letters. Pop (words appear one by one) or karaoke (words fill with the brand color). Chosen words are bigger. Drawn by FFmpeg | `subtitulos`; `tipografia-converzzo` `/sub-pop`, `/sub-karaoke` |
| `/916-infographic` | Counter, list, comparison, bar, cards, chat, or bubble | `grafica-datos`, `paso-a-paso`, `comparativo` |
| `/916-object` | Library SVG first, then a new SVG. Brand colors. Centered at chest height, or on the person's open hand | New |
| `/916-sound` | Sounds created with FFmpeg tones and noise | `efectos-sonido` |
| `/916-zoom` | Amount, speed, and return | `zoom-in`, `zoom-suave` |
| `/916-slow-motion` | Speed 0.2 to 0.9; slow or silent audio | `camara-lenta` |
| `/916-look` | Warm, cold, film, black and white, vintage, or vivid; grain | `look`, `grano` |
| `/916-logo` | 9 named spots, any point (`{ x, y }`, kept on screen), or full screen; size; start, end, or a given time | `logo-sting` |
| `/916-behind-letter` | Shows the words said at that time behind the person | New, using a cutout |
| `/916-color-pop` | The person stays in color; the background turns black and white, with soft start and end | `color-pop` |
| `/916-background` | The person on a new background: brand color, another color, photo, or video. The cutout edge is pulled in so the old background does not show | `cambiar-fondo` |
| `/916-collage-halftone` | The person as a printed halftone paper cutout with a white edge and shadow, on kraft paper with torn papers, moving every 3 frames like stop motion | `collage-halftone` |
| `/916-price-pop` | Price tag: old price struck through, new price rolling, discount stamp, optional note. Prices kept as written; never invented | `precio-pop` |

If no person is found, or an object is not recognizable in a check frame, the command explains it and adds nothing. For an object, it offers a 2D graphic instead.

### Styles

| Command | Effects |
|---|---|
| `/916-style-clean` | Silence, karaoke captions |
| `/916-style-infographic` | Silence, captions, infographic, object, sound |
| `/916-style-sales` | Silence (short), pop captions; chosen moments for central zoom, behind-letter, object, price-pop |
| `/916-style-mystery` | Silence, karaoke captions, color pop on the whole video; chosen moments for the `mystery` sound and one slow motion |
| `/916-style-vintage` | Silence, karaoke captions, collage-halftone on the whole video |

Clean, sales, mystery, and vintage follow the author's list of 2026-12-04, with silence cut in all of them. Vintage first used `/916-background` with the brand color; the author found the cutout poor on a plain color and chose collage-halftone, where the white paper edge hides the soft cutout edge.

A style changes rhythm, picture, and sound. The brand sets text and graphic colors.

### Brand

*   `/916-brand` saves the logo and at least 3 colors. A font is optional.
*   If a style runs and the logo or colors are missing, Claude asks for them first. `/916-brand` changes them later.
*   The sales style always uses the saved logo. Other styles show it only on request.
*   If the person has no logo, Claude saves that answer. The sales style then shows the brand name as text.

### Claude's work

*   **No levels:** Claude uses the request and default values. It asks only about missing or unclear information, such as names and numbers.
*   **Few tokens:** Claude reads a short plan summary, the needed part of the transcript, and up to 6 check frames per preview. It tries a new object at most 3 times. Requests from the person are not limited.
*   **Final video (author's choice):** the person asks for it in chat. There is no export command. In a new chat, the person runs any `/916-...` command first or names the project.
*   **Corrections:** they apply to one project. A rule is saved only when the person says "always". The newest saved rule wins, and the person's current request wins over any rule.
*   **Privacy:** before the first analysis, Claude says that the transcript and some frames go to Claude. It saves the answer. If the person declines, it stops.
*   **Limits:** `compile` checks 8 graphics, 3 sounds, and 3 objects for each 60 seconds of final video, rounded up. Style items over the limit are left out and reported. Direct requests may pass.
*   **Missing data:** an infographic without data appears only in previews. Final export removes it and reports it.

### Other choices by the author

*   **Speech to text:** faster-whisper gives a time for each word. Version 1.2.1 and the `small` and `medium` models are on the author's computer. Spanish accuracy is untested.
*   **Person cutout:** MediaPipe Selfie Segmenter (Apache 2.0). It is not installed. If the 3-second test fails, the author decides again.
*   **First system:** Windows with Edge. Since 0.3.0, macOS too: Chromium browsers first (they run without a window and without network, with the same code as Edge), and Safari through `safaridriver` only when none is installed, because it shows a window and needs a setting turned on once. On a Mac, FFmpeg comes from Homebrew's `ffmpeg-full`, because the plain formula has no libass for captions. Only Macs with an Apple chip: MediaPipe 0.10.35 has no Intel Mac wheel, so `setup.sh` reports `mac` as missing on an Intel Mac instead of failing during the install.

## Alternatives Considered

When the author chose without stating a reason, the entry gives the trade-off that was shown and says "no reason stated".

### HyperFrames for graphics

*   **Pros**: Free, works with Claude Code, and already has captions and animation.
*   **Cons**: Adds a large dependency. Its app already does much of this work, so there is less to learn.
*   **Reason for Rejection**: Rejected by author: prefers to draw graphics without that dependency for now.

### Three.js for flat objects

*   **Pros**: Could support 3D later. In one test, its picture looked almost the same as SVG.
*   **Cons**: Must be installed; its test code was 580 KB, against 4 KB for SVG.
*   **Reason for Rejection**: Rejected by author: SVG looks almost the same and needs no installation.

### Browser screenshots for each frame

*   **Pros**: Simple, and can capture any web page.
*   **Cons**: 60 frames took 2.6 to 122 seconds. Drawing inside the page took 0.4 to 0.6 seconds.
*   **Reason for Rejection**: Too slow and uneven in the test.

### Online editing or drawing services

*   **Pros**: Less work for the computer.
*   **Cons**: Videos leave the computer and services may cost money.
*   **Reason for Rejection**: Rejected by author: the work must stay on the computer that runs the skill.

### Full plan copy after each change

*   **Pros**: An old plan can be recovered as it was.
*   **Cons**: Removing an old change while keeping newer ones requires comparing copies.
*   **Reason for Rejection**: Rejected by author: chose the recipe; no reason stated. The recipe makes it easier to remove a middle change, but needs old effect versions.

### RVM or U2-Net for the person cutout

*   **Pros**: RVM is made for video. U2-Net also cuts out objects.
*   **Cons**: RVM uses GPL-3.0, which may require sharing code if the skill is shared. U2-Net is not made for video, so edges may shake.
*   **Reason for Rejection**: Rejected by author: chose MediaPipe; no reason stated. None was tested.

### Whisper inside FFmpeg

*   **Pros**: Adds fewer programs.
*   **Cons**: Its options do not include a time for each word, and no model was found on the computer.
*   **Reason for Rejection**: Rejected by author: chose faster-whisper; no reason stated.

### Simple and Advanced levels

*   **Pros**: Advanced lets the person approve the plan before editing.
*   **Cons**: More to learn when each effect already has its own command.
*   **Reason for Rejection**: Rejected by author: Advanced is not needed.

### One general command

*   **Pros**: A beginner does not need to know which command to use.
*   **Cons**: Hides the difference between styles and effects.
*   **Reason for Rejection**: Rejected by author: each style and effect needs its own command.

### Build one style before all effects

*   **Pros**: Gives a complete video sooner.
*   **Cons**: Only part of the collection exists at first.
*   **Reason for Rejection**: Rejected by author: wants all effects first, because styles use them.

### Add styles together, or start over

*   **Pros**: Adding loses nothing. Starting over gives a simple result.
*   **Cons**: Added styles can clash. Starting over loses the person's changes.
*   **Reason for Rejection**: Rejected by author: chose to replace only the old style's work; no reason stated.

### Downloaded sounds or `efectos-converzzo` sounds

*   **Pros**: May sound more real, and some are ready to use.
*   **Cons**: Each download needs a license check. The `efectos-converzzo` sounds say "free to use" without a formal license.
*   **Reason for Rejection**: Rejected by author: chose to create sounds; no reason stated. Created sounds may seem artificial.

### Earlier ideas left out of the first version

*   **Pros**: Context questions, repeated-take detection, face following, automatic important pauses, and four more templates could improve the result. Replacing an unclear object with a 2D graphic directly would save a question.
*   **Cons**: More work; face following and repeated takes are the hardest.
*   **Reason for Rejection**: Rejected by author: chose the design over the earlier brief for all six; no reason stated.

### A fixed rule for silence, or no limit on effects

*   **Pros**: Fewer options and less to check.
*   **Cons**: A fixed cut can remove useful pauses. Too many effects compete with the speaker.
*   **Reason for Rejection**: Rejected by author: silence must be adjustable and effects need a maximum per minute.

## Non-Functional Requirements

*   **Security:** SVG and transcript text are untrusted. Chromium browsers run with a temporary profile, a page policy that blocks network use, and no remote address except its local control port.
*   **Privacy:** no engine script uploads files. Only text and frames Claude opens leave the computer.
*   **Recovery:** files are written under a temporary name, then renamed. A failed render keeps the last good preview and final video.
*   **Space:** the cache may be deleted at any time. Keep the last 3 previews and every final video. Final names never repeat: `final-001.mp4`, `final-002.mp4`.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Build order and stop points

| Phase | Work | Must pass before continuing |
|---|---|---|
| 0. Trials | Full drawing path, Spanish transcript, MediaPipe on 3 seconds | Timing, accuracy, and edge checks in "Trials" below. If one fails, the author decides |
| 1. Base | Install, brand, project, recipe, compile, undo, preview, export | One real video exports with no effects; undo works |
| 2. Simple effects | join, cut-silence, captions, sound, zoom, look, logo | Each works alone and with all earlier effects |
| 3. Drawn and time effects | infographic, object, slow-motion | Same test; captions stay within 1 frame of their words |
| 4. Hard effect | behind-letter | Author accepts edges. Styles do not depend on it |
| 5. Styles | clean, infographic, sales, mystery, vintage | Switching keeps the person's steps; undo restores the old style |

### Shared rules

*   **Effect module:** exports `name`, `version`, `kind` (`time`, `picture`, `layer`, or `audio`), `validate(options, context)`, `plan(step, context)`, and `render(item, context)`. `validate` runs before a step is saved.
*   **Recipe step:** `{ id, command, effectVersion, owner, group, anchor: { source, start, end, wordIds }, options, replaces }`. `owner` is `person` or `style:<run id>`. Times are seconds in the original file.
*   **Result:** every CLI command prints one JSON object: `{ ok, code, message, data }`. `message` is short English that Claude translates.
*   **Safe area:** 60 px at left and right, 220 px at top, 420 px at bottom.
*   **Project choice:** use the project named by the person; otherwise the newest one in the current folder. Ask if two were used the same day.
*   **Default font:** Arial. Default colors exist only in tests.

### Target Files to Create/Modify

All files are new unless marked Modify. Paths start at the project root.

#### 1. Root files

| File | What and why |
|---|---|
| `./README.md` | How to install, use, update, and remove the commands |
| `./CLAUDE.md` (Modify) | Project rules: English development, no npm packages, no changes to originals |
| `./NOTICE.md` | Credits and licenses for references, MediaPipe, faster-whisper, and fonts |
| `./.claude-plugin/marketplace.json` | The marketplace that lists the plugin |
| `./plugins/916-video-editor/.claude-plugin/plugin.json` | Plugin name, version, and description |
| `./VERSION` | Editor version; the same number goes in `plugin.json`, `marketplace.json`, and `package.json` |
| `./package.json` | Node 22 or later, test command, no packages |
| `./requirements.txt` | Fixed versions of faster-whisper and MediaPipe. The Phase 0 trial sets them and the Python version |
| `./.gitignore` | Leaves out videos, cache, models, and Python environments |
| `./setup.ps1`, `./setup.sh` | Windows and Mac. Checks FFmpeg, Node, a browser, and Python; reports what is missing; with the person's OK, installs the Python parts and the MediaPipe models (hash checked). Never touches the profile |
| `./uninstall.ps1`, `./uninstall.sh` | Windows and Mac. Removes the Python parts and models, and copies left by the old installer. Keeps profile and projects unless the person asks |

Since version 0.2.0, the files in this list from `./NOTICE.md` on, and the `./engine/` and `./skills/` files below, are inside `./plugins/916-video-editor/`. `./tests/`, `./docs/`, and `./package.json` stay at the top of the repository and are not part of the plugin.

#### 2. Engine

| File | What and why |
|---|---|
| `./engine/cli.mjs` | One entry: `doctor`, `brand get/set`, `consent`, `rules`, `project new/status`, `step add`, `undo`, `compile`, `preview`, `frames`, `export` |
| `./engine/lib/paths.mjs` | Finds profile, engine, and project folders; handles spaces and accents |
| `./engine/lib/errors.mjs` | Error codes and messages shared by all scripts |
| `./engine/lib/run.mjs` | Starts programs with argument lists, never shell text; limits time and saves logs |
| `./engine/lib/doctor.mjs` | Checks programs, versions, models, and free space |
| `./engine/lib/profile.mjs` | Saves consent and "always" rules; newest rule wins |
| `./engine/lib/brand.mjs` | Validates logo or brand name, at least 3 colors, and optional font; copies them to the profile |
| `./engine/lib/project.mjs` | Creates a project; stores source names, hashes, and the brand used |
| `./engine/lib/recipe.mjs` | Adds, replaces, and undoes step groups; saves atomically |
| `./engine/lib/compile.mjs` | Replays the recipe into `plan.json`; reports inactive items |
| `./engine/lib/timeline.mjs` | Maps original, preview, and final times through join, cut, and slow motion |
| `./engine/lib/options.mjs` | Shared option checks for effects |
| `./engine/lib/limits.mjs` | Applies the 8 / 3 / 3 limits |
| `./engine/lib/effects.mjs` | Loads the exact effect version a step names |
| `./engine/lib/styles.mjs` | Turns a style file into one group of steps; supersedes the previous style |
| `./engine/lib/sources.mjs` | Reads video data; prepares 30 fps, 1080×1920, normal color, and crop |
| `./engine/lib/transcript.mjs` | Calls the Python transcript script, caches it, and returns a requested part |
| `./engine/lib/silence.mjs` | Keeps gaps that are both between words and quiet; leaves 0.12 s on each side |
| `./engine/lib/browser.mjs` | Finds a browser (Edge on Windows; Edge, Chrome, Brave, Chromium, then Safari on a Mac), starts it, draws canvas frames, and writes PNG files in groups of 30. A browser that does not start gives way to the next one |
| `./engine/lib/svg-check.mjs` | Allows known drawing tags and attributes; rejects all others |
| `./engine/lib/matte.mjs` | Calls the Python cutout script for one range |
| `./engine/lib/person.mjs` | Shared by color pop and background: checks for a person, cuts the person from one range |
| `./engine/lib/ass.mjs` | Writes the subtitle files that FFmpeg draws; grouping is in the captions effect |
| `./engine/lib/render.mjs`, `./engine/lib/export.mjs` | Mix voice and sounds (render) and set -14 LUFS (export); no separate audio file |
| `./engine/lib/cache.mjs` | Names parts by the hash of inputs; removes old previews |
| `./engine/lib/render.mjs` | Runs the rendering order and reuses cached parts |
| `./engine/lib/preview.mjs` | Makes the 540×960 preview and saves its time table |
| `./engine/lib/export.mjs` | Removes missing-data templates, makes the final MP4, and checks size, length, sound, and sync |
| `./engine/lib/frames.mjs` | Saves up to 6 check frames |
| `./engine/python/transcribe.py` | Writes words with start, end, and confidence, in UTF-8 |
| `./engine/python/hands.py` | Finds the open hand 10 times per second for `/916-object` on a hand |
| `./engine/lib/hands.mjs` | Calls the hand script, caches it, and smooths the path |
| `./engine/lib/recolor.mjs` | Changes object colors to brand colors; keeps white shines and black shadows |
| `./engine/python/matte.py` | Writes one transparent person image per frame; reports frames with no person |
| `./engine/lib/draw.mjs` | Builds the SVG for one time; same input always gives the same frame. The browser opens a blank page and only turns SVG into PNG |
| `./engine/GUIDE.md` | Shared steps for Claude: check setup, privacy notice, ask, add step, preview, review frames, answer, export |

#### 3. Effects

Each file holds validation, planning, and rendering for one command. One folder per effect keeps old versions.

| File | Main options |
|---|---|
| `./engine/effects/join/v1.mjs` | `sources`, in confirmed order |
| `./engine/effects/cut-silence/v1.mjs` | `minimum` 0.7, `margin` 0.12, `protect` ranges |
| `./engine/effects/captions/v1.mjs` | `mode` pop or karaoke, `maxWords` 3, `highlightWordIds`, `corrections`, `upper` |
| `./engine/effects/infographic/v1.mjs` | `template`, `data`, `duration` 4, `position` bottom (on the chest, above the captions; it shrinks to fit), `missing` |
| `./engine/effects/object/v1.mjs` | `name`, `svgFile`, `position` center (chest height) or hand (follows the open hand, found with MediaPipe Hand Landmarker), `colors` brand, `duration` 2 |
| `./engine/effects/sound/v1.mjs` | `sound`, `volume` 0.35 |
| `./engine/effects/zoom/v1.mjs` | `amount` 1.25, `speed` 0.45, `center`, `return` |
| `./engine/effects/slow-motion/v1.mjs` | `speed` 0.5, `audio` slow or silent |
| `./engine/effects/look/v1.mjs` | `look`, `strength` 1, `grain` 0 to 2 |
| `./engine/effects/logo/v1.mjs` | `position`, `start`, `duration` 2 |
| `./engine/effects/color-pop/v1.mjs` | `transition`; no anchor means the whole video |
| `./engine/effects/background/v1.mjs` | `color` (brand or hex) or `file` (copied into the project), `blur`, `transition` |
| `./engine/effects/collage-halftone/v1.mjs` | `paper`, `ink`, `accent` (brand by default), `transition`; halftone with FFmpeg `geq` at half size; torn papers drawn as SVG |
| `./engine/effects/price-pop/v1.mjs` | `product`, `before`, `now`, `discount`, `note`, `side`, `duration`, `missing.ask`; sounds `appear` and `stamp` |
| `./engine/effects/behind-letter/v1.mjs` | `text` 1 to 3 words from the transcript, `duration` up to 4, `color`. Letters as large as fit (up to 380 px), above the head; the head covers the lower 35% of the last line (author's request after phase 0) |

#### 4. Infographics, objects, sounds, and styles

| Files | What and why |
|---|---|
| `./engine/templates/counter.mjs`, `./engine/templates/list.mjs`, `./engine/templates/comparison.mjs`, `./engine/templates/bar.mjs`, `./engine/templates/cards.mjs`, `./engine/templates/chat.mjs`, `./engine/templates/bubble.mjs` | One SVG infographic each. Data in, drawing out; they never create numbers |
| `./engine/templates/missing-data.mjs` | Preview-only message asking for data |
| `./engine/objects/cup.svg`, `./engine/objects/phone.svg`, `./engine/objects/house.svg`, `./engine/objects/car.svg`, `./engine/objects/book.svg`, `./engine/objects/coin.svg`, `./engine/objects/clock.svg`, `./engine/objects/heart.svg`, `./engine/objects/star.svg`, `./engine/objects/laptop.svg`, `./engine/objects/glasses.svg` | First object library, drawn for this project. Glasses were added for the author's business. Objects get a white edge so they read on dark videos |
| `./engine/sounds/sounds.json` | FFmpeg settings for `appear`, `whoosh`, `hit`, `notice`, and `key` |
| `./engine/lib/sounds.mjs` | Creates each sound with FFmpeg the first time it is used, and keeps it in the engine home |
| `./engine/styles/clean.json`, `./engine/styles/infographic.json`, `./engine/styles/sales.json`, `./engine/styles/mystery.json`, `./engine/styles/vintage.json` | Effects and default options for each style |

#### 5. Schemas

| Files | What and why |
|---|---|
| `./engine/schemas/brand.schema.json`, `./engine/schemas/profile.schema.json`, `./engine/schemas/project.schema.json`, `./engine/schemas/recipe.schema.json`, `./engine/schemas/plan.schema.json`, `./engine/schemas/style.schema.json` | Describe saved data, each with a version number |
| `./engine/lib/schema.mjs` | Checks the schema features used here, without a package |

#### 6. Command files

Each file tells Claude when to use one command, which questions are allowed, and which options to send. It then follows `GUIDE.md`.

| Type | Files |
|---|---|
| Effects | `./skills/916-join/SKILL.md`, `./skills/916-cut-silence/SKILL.md`, `./skills/916-captions-pop/SKILL.md`, `./skills/916-captions-karaoke/SKILL.md`, `./skills/916-infographic/SKILL.md`, `./skills/916-object/SKILL.md`, `./skills/916-sound/SKILL.md`, `./skills/916-zoom/SKILL.md`, `./skills/916-slow-motion/SKILL.md`, `./skills/916-look/SKILL.md`, `./skills/916-logo/SKILL.md`, `./skills/916-behind-letter/SKILL.md`, `./skills/916-color-pop/SKILL.md`, `./skills/916-background/SKILL.md`, `./skills/916-price-pop/SKILL.md`, `./skills/916-collage-halftone/SKILL.md` |
| Styles | `./skills/916-style-clean/SKILL.md`, `./skills/916-style-infographic/SKILL.md`, `./skills/916-style-sales/SKILL.md`, `./skills/916-style-mystery/SKILL.md`, `./skills/916-style-vintage/SKILL.md`. Their descriptions say they edit the whole video |
| Support | `./skills/916-brand/SKILL.md`, `./skills/916-undo/SKILL.md` |

#### 7. Tests

| File | What it checks |
|---|---|
| `./tests/helpers.mjs` | Creates small test videos, so no personal video is stored |
| `./tests/recipe.test.mjs` | Add, replace, undo, groups, and missing effect versions |
| `./tests/timeline.test.mjs` | 2:50 in a preview maps correctly after join, cut, and slow motion |
| `./tests/recipe.test.mjs` (safe change) | One changed item leaves every other plan item equal |
| `./tests/styles.test.mjs` | Style switch, style undo, missing brand, and sales logo |
| `./tests/brand.test.mjs` | At least 3 colors, no logo, and update keeps the brand |
| `./tests/effects.test.mjs` (limits) | Limits, rounding, and direct requests |
| `./tests/svg-check.test.mjs` | Scripts, links, and outside files are rejected |
| `./tests/export.test.mjs` | No missing-data template, 1080×1920, sync, and unchanged source hash |
| `./tests/effects.test.mjs` | Each effect alone and each pair of effects compiles; failed input adds no step |
| All tests | Test folders and file names use spaces and accents (`916 prueba ñ`, `vídeo uno.mp4`) |
| `./tests/manual.md` | Trials and visual checks that need a person |

### Trials

1.  **Drawing:** one 60-second video with 8 graphics. Measure drawing, writing, joining, preview, and final time three times. Pass: goal 10 in all runs.
2.  **Speech:** one 60-second Spanish clip. Compare words by hand. Pass: at least 95% of words are right and checked caption starts are within 0.15 s.
3.  **Cutout:** 3 seconds with hair and moving hands. Pass: the author accepts the edges.

### Verification Plan

*   **Build:** none; Node runs the files directly.
*   **Automatic tests:** `node --test tests/`, using samples created by the test files.
*   **Coverage:** every file in `engine/lib/` and every effect has at least one passing and one failing test.
*   **Full check:** install on a Windows account without the project, run all five user journeys, update, and confirm brand and project files are unchanged.
*   **Visual check:** the author watches one preview and final video for every effect and style.

--------------------------------------------------------------------------------

*Drafted with EGM*
