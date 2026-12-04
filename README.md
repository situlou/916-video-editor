# 916 video editor

Claude Code commands that edit vertical 9:16 videos (TikTok, Reels, Shorts) for people who do not know how to edit. The person talks to Claude in plain words, for example "cut the pauses and add captions in my brand colors", and Claude runs the `/916-*` commands on their computer.

- Everything runs locally on Windows: no editing or upload service.
- The original video is never changed. Each edit is saved as a list of steps, so it can be undone or changed later.
- Colors, font, and logo come from the person's brand, saved once with `/916-brand`.

Status: version 0.1.0. All effects and styles work and pass the tests; they still need a full check inside Claude.

Design: [docs/designs/916-video-editor.md](docs/designs/916-video-editor.md).

## How it works

1. **Brand.** `/916-brand` saves the brand name, 3 colors, font, and logo. Every style needs it.
2. **Project.** The first command on a video creates a project folder next to it: `916-projects/<video name>/`.
3. **Edit.** Each command adds steps to the project's recipe (`recipe.json`). A style adds many steps at once, as one change.
4. **Preview.** Claude makes a small preview (540×960) and checks a few frames: captions readable, graphics not over the face.
5. **Changes.** The person asks for changes as often as they want. `/916-undo` removes the last change.
6. **Final video.** Claude exports a 1080×1920 video at −14 LUFS into `final/`, then offers to free space.

What is in a project folder:

| Path | Content |
|---|---|
| `project.json`, `recipe.json` | The videos used and the list of changes |
| `previews/` | The last 3 previews |
| `final/` | The finished videos |
| `cache/` | Pieces kept to make the next preview faster; old ones are removed after each render |

When the video is done, `clean` removes the cache and previews. It keeps the recipe, the final videos, and the transcript, so the video can still be changed later.

## Effects

| Command | Version | What it does | Main options |
|---|---|---|---|
| `/916-brand` | — | Saves the brand once: name, 3 colors, font, logo. Every style needs it | — |
| `/916-undo` | — | Removes the last change: one effect or a whole style | — |
| `/916-join` | v1 | Joins several videos in the chosen order | `sources` |
| `/916-cut-silence` | v1 | Cuts pauses without cutting words | `minimum`, `margin`, `protect` |
| `/916-captions-pop` | v1 | Captions where each word appears as it is said | `maxWords`, `highlightWordIds`, `corrections` |
| `/916-captions-karaoke` | v1 | Captions in groups; each word fills with the brand color as it is said | `maxWords`, `highlightWordIds`, `corrections` |
| `/916-sound` | v1 | A short sound: appear, whoosh, hit, notice, key, mystery, stamp | `sound`, `volume` |
| `/916-zoom` | v1 | Moves the camera closer, then back | `amount`, `speed`, `center` |
| `/916-look` | v1 | Changes the color: warm, cold, film, black and white, vintage, vivid | `look`, `strength`, `grain`, `vignette` |
| `/916-logo` | v1 | Shows the logo (or the brand name) in a corner or full screen | `position`, `when`, `duration` |
| `/916-infographic` | v1 | Animated graphics with the person's data: counter, list, comparison, bar, cards, chat, bubble. Never invents data | `template`, `data`, `revealWordIds` |
| `/916-object` | v1 | A drawn object in brand colors, centered or on the person's open hand | `name`, `position`, `size` |
| `/916-slow-motion` | v1 | Slows a moment down | `speed`, `audio` |
| `/916-behind-letter` | v1 | 1 to 3 big words behind the person's head | `text`, `duration`, `color` |
| `/916-color-pop` | v1 | The person in color, the background in black and white | `transition` |
| `/916-background` | v1 | A new background behind the person: color, photo, or video | `color`, `file`, `blur` |
| `/916-price-pop` | v1 | Price tag: old price struck through, new price rolling, discount stamp. Never invents prices | `product`, `before`, `now`, `note` |
| `/916-collage-halftone` | v1 | The person as a printed paper cutout on kraft paper, moving like stop motion | `paper`, `ink`, `accent` |

Effects that cut out the person need one person clearly visible; if there is none, nothing is added and Claude explains why.

## Styles

A style edits the whole video in one go, as one change: `/916-undo` removes it, and another style replaces it. The person's own requests win over the style.

| Command | Version | Best for | Whole video | Moments Claude chooses (per minute) |
|---|---|---|---|---|
| `/916-style-clean` | 2 | Any video | Cut silence, karaoke captions | None |
| `/916-style-infographic` | 1 | Tips, steps, numbers | Cut silence, karaoke captions | Up to 4 infographics, 2 objects, 3 sounds |
| `/916-style-sales` | 2 | Products and offers | Cut silence (short), pop captions | Up to 4 zooms, 3 behind-letter, 3 objects, 3 price tags |
| `/916-style-mystery` | 2 | Stories and reveals | Cut silence, karaoke captions, color pop | Up to 3 mystery sounds, 1 slow motion |
| `/916-style-vintage` | 2 | Creative, retro feel | Cut silence, karaoke captions, collage halftone | None |

## Versions

There are three kinds of version:

| What | Where | Rule |
|---|---|---|
| The editor | `VERSION` and `package.json` | `MAJOR.MINOR.PATCH`. PATCH: a fix. MINOR: a new effect, style, or option that does not change old videos. MAJOR: a change that breaks old projects or commands |
| An effect | `engine/effects/<name>/v1.mjs`, `v2.mjs`, … | A new file when the effect would look or sound different in an old video. Each step in a recipe saves the effect version it was made with, so old projects stay the same |
| A style | `"version"` in `engine/styles/<name>.json` | Goes up when the style's contents change. Already edited videos keep their steps |

Each installed editor version stays in `~/.916-video/engine/<version>`; `current` points to the newest. An update never changes the brand or the projects.

### History

| Version | Date | Changes |
|---|---|---|
| 0.1.0 | 2026-12-04 | First version. 16 effects and 5 styles. Clean, sales, mystery, and vintage styles at version 2: silence cut in all; sales with central zooms, behind-letter, objects, and price tags; mystery with color pop, mystery sound, and slow motion; vintage with collage halftone. Automatic cache cleaning, a `clean` command, and lighter final videos |

When you change the version, add a line here.

## Install

### What you need

- Windows 10 or 11
- [Claude Code](https://claude.com/claude-code)
- Node 22 or later
- FFmpeg (with `ffprobe`) on the `PATH`
- Microsoft Edge (comes with Windows)
- Python 3.13 (tested)

Check them in PowerShell:

```powershell
node --version; ffmpeg -version; python --version
```

### Install or update

From the repository folder:

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1
```

The script:

1. Creates a Python environment in `~/.916-video/venv` and installs `requirements.txt` (about 600 MB).
2. Downloads the MediaPipe cutout and hand models (about 10 MB) and checks their hashes.
3. Copies the engine to `~/.916-video/engine/<version>` and points `~/.916-video/current` at it. Older versions stay for older projects.
4. Copies each `skills/916-*/SKILL.md` to `~/.claude/skills/`.

The speech model (about 1.5 GB) downloads the first time captions are made. The brand in `~/.916-video/profile` is never touched by an update.

Options: `-Yes` skips the question; `-HomeDir <folder>` installs for another home folder.

Then open Claude Code in the folder with your video and type, for example, `/916-brand`, then `/916-style-clean`.

### Remove

```powershell
powershell -ExecutionPolicy Bypass -File uninstall.ps1
```

This removes the commands, engine, Python environment, and models. Add `-RemoveBrand` to erase the brand too. Video projects are never removed.

## Repository layout

| Path | Content |
|---|---|
| `engine/cli.mjs` | Entry point. Every call prints one JSON object: `{ ok, code, message, data }` |
| `engine/lib/` | Projects, recipe, timeline, rendering, cache, brand, transcript, cutout |
| `engine/effects/<name>/v1.mjs` | One folder per effect. Each exports `validate` and `render` |
| `engine/styles/*.json` | The styles |
| `engine/templates/`, `engine/objects/`, `engine/sounds/` | Infographic templates, object drawings, sound formulas |
| `engine/python/` | Transcription (faster-whisper), person cutout and hands (MediaPipe) |
| `engine/schemas/` | JSON schemas for the brand, project, recipe, style, and plan |
| `engine/GUIDE.md` | Shared steps every command follows |
| `skills/916-*/SKILL.md` | One file per command: what Claude does for it |
| `tests/` | Automatic tests (`*.test.mjs`) and manual check notes (`manual.md`) |
| `docs/designs/` | The design |

## Contributing

### Branches

- `main`: released versions only. Nobody pushes to it directly.
- `dev`: the next version. Every change goes here first.
- Your branch: made from `dev`, one change per branch, named by what it does: `feature/<name>`, `fix/<name>`, or `docs/<name>`.

Steps:

```bash
git checkout dev
git pull
git checkout -b feature/my-effect
# ... make the change, run npm test ...
git push -u origin feature/my-effect
```

1. Open a pull request from your branch **to `dev`**. Say what changed, why, and how you checked it (tests, and a preview if the picture changes).
2. After review and passing tests, it is merged into `dev`.
3. When `dev` is ready for a release, a pull request **from `dev` to `main`** is opened. Before merging it, update `VERSION` and `package.json`, add a line to the version history in this README, and check the main commands inside Claude.

### Rules

- **No npm packages.** Only Node 22+, FFmpeg, Edge, and the Python packages in `requirements.txt`.
- **Never change a source video**, and never write to the profile folder during an update.
- **Run `npm test`** before opening a pull request. All tests must pass.
- **No test material in the repository**: no videos, no `916-projects/`, no `samples/`, no `prueba_*` files. `.gitignore` already excludes them. Test code in `tests/` is welcome.
- Write code, comments, names, and documents in English. Messages to the person in the skills follow their language.
- Effects that use ideas from other projects say so in a comment and in `NOTICE.md`. Do not copy code.

### Tests

```bash
npm test
```

Cutout and hand tests run only when these are set:

| Variable | Value |
|---|---|
| `VIDEO916_TEST_PYTHON` | Path to the Python of the installed environment |
| `VIDEO916_TEST_MODELS` | Folder with `selfie_segmenter.tflite` and `hand_landmarker.task` |
| `VIDEO916_TEST_PERSON` | A video of a person, for a full check |

### Add an effect

1. Create `engine/effects/<name>/v1.mjs`. Export `name`, `version`, `kind` (`time`, `picture`, `layer`, or `audio`), `validate(options, ctx)`, and `render(item, ctx)`. Look at `zoom` (simple), `color-pop` (cutout), or `price-pop` (drawn graphic).
2. `validate` checks every option and fails with a clear code and message. It never invents data.
3. Create `skills/916-<name>/SKILL.md`: when to use it, its options, and an example step.
4. Add tests in `tests/`.
5. Add the effect to the table in this README and to the design.

To change how an existing effect looks in a way that changes old videos, add `v2.mjs` instead of editing `v1.mjs`: projects keep the version they were made with.

### Add or change a style

Edit or add `engine/styles/<name>.json` (`whole`, `moments` with `perMinute`, and `guide`) and its `skills/916-style-<name>/SKILL.md`. The tests check that every style uses only existing effects.

## Credits

See [NOTICE.md](NOTICE.md). MediaPipe models (Apache 2.0), faster-whisper and Whisper (MIT). Ideas from `efectos-converzzo`, `tipografia-converzzo`, and `editar-mis-reels` (MIT); no code copied.

## License

[MIT](LICENSE). Free to use, change, and share, including for commercial use, as long as the copyright notice and license stay with the code. It comes with no warranty.
