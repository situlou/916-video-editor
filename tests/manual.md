# Manual trials

## Phase 0 (2026-12-03, author's Windows computer)

| Trial | Result | Status |
|---|---|---|
| Python | Python 3.13.12 runs MediaPipe 0.10.35 and faster-whisper 1.2.1. Environment size: 575 MB | Pass |
| Drawing | 60 s video, 8 copies of one simple graphic (960 frames), three runs: 31.4 to 31.6 s in total. Draw and write 13 s, preview 6.4 s, final 11.7 s | Pass for this part; no transcript, cutout, or other effects included |
| Cutout | Two 3 s clips, 90 frames each: 5.1 s and 4.6 s. The near clip ends with only about half of it showing text | Accepted by the author ("passable"). The text must be larger and higher |
| Speech | English, 34 s clip: `small` 6 s, `medium` 15 s. `small` made several mistakes (for example "he can now" instead of "you can now") | See Spanish row |
| Spanish | 24 s clip, `medium`: 9 s. 31 of 35 words without help; 35 of 35 with the brand name as a hint. The clip is shorter than the planned 60 s. Four of five checked starts were within 0.09 s; the first was 0.41 s early and is now moved to the sound (3.34 to 3.75) | Accepted with a shorter clip |

Finding: faster-whisper could not open the video with the installed PyAV. FFmpeg must decode the audio to 16 kHz mono and pass it in.

## Phase 2 check (author's clip, a copy)

Cut silence, captions with highlighted words, whoosh sound, zoom, warm look, and brand name at the end, all together. 23.5 s became 16.7 s. Preview took 11 s and final export took 4.4 s, with the transcript already saved. The original's hash is unchanged. Output: `samples/phase2-final.mp4`. Waiting for the author to watch it.

Captions now have two types, at the author's request: pop and karaoke (`samples/captions-pop.mp4`, `samples/captions-karaoke.mp4`). Frames checked: pop adds one word at a time without moving the line; karaoke fills words with color in time.

## Phase 3 check (author's clip, a copy)

List infographic, glasses object, a missing-data counter, slow motion on "Bienvenido", sound, cut silence, and karaoke captions together. 17.9 s final. First preview, with drawing, 24 s; final export 7.5 s. The missing-data box showed in the preview and was left out of the final, with a report. First try put the list over the face, so the default became the chest, above the captions; objects got a white edge because dark lines disappeared on the dark video. Output: `samples/phase3-final.mp4`. Waiting for the author to watch it.

Object change, at the author's request: objects take the brand colors and are centered, or sit on an open hand. Hand found in 30 of 30 samples of `prueba_texto_detras.mp4`; finding took about 2 s. First try put the object above the palm and covered the face, so it now sits on the palm, smaller. The exact center covered the mouth, so center is at chest height. Outputs: `samples/object-hand.mp4`, `samples/object-center.mp4`.

## Phase 4 check (author's clip, a copy)

Behind-letter with "Hola" (words from the transcript) and "calidad", plus karaoke captions. Letters are now up to 380 px and sit above the head, which covers the lower part of the last line, as the author asked. Adding the step, with the person check, took 16 s the first time; preview 8 to 16 s. Output: `samples/behind-letter.mp4`. Waiting for the author to watch it.

## Phase 5 check (author's clip, a copy)

Sales style (2 zooms, 2 sounds, pop captions, vivid look, brand name at the end) gave 16.0 s. Switching to mystery (pauses kept, cold look with grain, slow zoom, slow motion on "Bienvenido") gave 24.7 s. Undo brought sales back with the same items. The "notice" sound failed the first time (commas in its formula); now every sound is built in a test. Outputs: `samples/style-sales.mp4`, `samples/style-mystery.mp4`.

## Style check on the author's video (black and blue brand)

Clean 16.7 s, sales 16.0 s, vintage 23.5 s, mystery 24.7 s, infographic 16.7 s. Found while checking vintage: every color look returned the original picture, because `blend` puts its first input on top and the original was first. Grain and dark edges were the only visible change before. Fixed, and a test now measures that the color changes. Vintage was made stronger (sepia, faded blacks, dark edges) and mystery got dark edges, because the author's video is already dark.

## New style setup (author's list of 2026-12-04)

Clean: karaoke captions only. Mystery: karaoke captions, color pop on the whole video, `mystery` sound. Vintage: karaoke captions, brand-color background. Sales: pop captions, behind-letter, object, price-pop. All four keep pauses: 23.5 s on the author's video. Color pop measured: wall saturation 0.92 → 0.04, face kept at 24; the effect is subtle on this video because the wall is already gray. The new background first showed the dark wall around the hair; the cutout edge is now pulled in for backgrounds. The video names no price, so the sales price tag stayed a "missing" box in the preview and was left out of the export. Previews took 7 to 22 s.

## Second setup (author's request, same day)

Silence cut in all four styles; slow motion back in mystery; quick central zooms in sales. Vintage now uses the new collage-halftone effect: the plain-color background showed a poor cutout. Collage on the author's dark video first printed almost black; the light is now stretched before the halftone. Results: clean 16.7 s, sales 16.0 s, mystery 17.9 s, vintage 16.7 s. Collage preview took 39 s for the whole video.

## Price tag fix (author's test)

The author saw the price leave the tag. Text width was estimated as for a normal font, but the price uses a heavy font and grows 8% when it lands. The tag now uses heavy-font widths, grows up to the screen width, and shrinks the price only past that. A drawn test checks that no pixel leaves the card for prices from `$99` to `$10.000.000,00`. Drawing it also showed that long prices never stopped rolling on their last digits; fixed.

## Mac check (0.3.0, still to do on a real Mac)

On an Apple-chip Mac with macOS 14 or later, in Claude Code or the Code tab of Claude Desktop:

| Trial | What to confirm | Status |
|---|---|---|
| Setup | `bash setup.sh` prints `MISSING ...` until Node, FFmpeg, Python 3.12 or 3.13, and Edge or Chrome are there; then `NEEDS_SETUP`; `--install` prints `READY` | To do |
| Tests | `VIDEO916_TEST_PYTHON=~/.916-video/venv/bin/python3 npm test` passes, with the drawing tests not skipped | To do |
| Captions | `/916-captions-karaoke` on a short clip: words, Arial or the brand font, and the brand color look like on Windows | To do |
| Drawing and cutout | `/916-style-infographic` and `/916-background` on the same clip: drawings and cutout appear | To do |
| Cloud | In Claude Desktop Chat or Cowork, a command stops at once and says to use the Code tab | To do |
