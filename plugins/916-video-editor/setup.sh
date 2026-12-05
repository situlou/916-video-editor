#!/bin/bash
# Prepares the 916 video editor plugin on a Mac. The Windows version is setup.ps1. It never touches the brand (profile folder) or video projects.
# Without --install it only checks, and prints one line:
#   READY            everything is in place
#   MISSING <names>  programs to install first (node, ffmpeg, ffprobe, python, browser)
#                    "mac" means this Mac has an Intel chip: MediaPipe has no Mac version for it, so the editor cannot run here
#   NEEDS_SETUP      the Python parts and models are not here yet; run again with --install (about 600 MB, a few minutes)
# With --install it installs the Python parts and models into ~/.916-video, then prints READY, or FAILED <reason>.
# --home <folder> uses another home folder (for tests).
set -u
install=0
home_dir="$HOME"
while [ $# -gt 0 ]; do
  case "$1" in
    --install) install=1 ;;
    --home) shift; home_dir="$1" ;;
  esac
  shift
done
root="$(cd "$(dirname "$0")" && pwd)"
base="$home_dir/.916-video"
venv="$base/venv"
py="$venv/bin/python"
models="$base/models"
marker="$base/ready.txt"

# Homebrew's plain ffmpeg has no libass (captions); ffmpeg-full has it but stays off the PATH. The engine looks there too.
for d in /opt/homebrew/opt/ffmpeg-full/bin /usr/local/opt/ffmpeg-full/bin; do
  if [ -x "$d/ffmpeg" ]; then PATH="$d:$PATH"; break; fi
done
for d in /opt/homebrew/bin /usr/local/bin; do
  case ":$PATH:" in *":$d:"*) ;; *) [ -d "$d" ] && PATH="$PATH:$d" ;; esac
done

names=('selfie_segmenter.tflite' 'hand_landmarker.task')
hashes=('191AC9529AE506EE0BEEFA6B2C945A172DAB9D07D1E802A290A4E4038226658B' 'FBC2A30080C3C557093B5DDFC334698132EB341044CCEE322CCF8BCF3607CDE1')
urls=('https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite'
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task')
sha() { shasum -a 256 "$1" | cut -d' ' -f1 | tr '[:lower:]' '[:upper:]'; }
# The marker names what was installed: a new requirements file or model means setting up again.
requirements="$root/requirements.txt"
want="$(sha "$requirements") ${hashes[*]}"

# The newest Python from 3.10 up.
system_python=''
for p in python3.13 python3.12 python3.11 python3.10 python3; do
  if command -v "$p" >/dev/null 2>&1 && "$p" -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>/dev/null; then system_python="$p"; break; fi
done

missing=()
# hw.optional.arm64 is 1 on an Apple chip, even in a shell running under Rosetta.
[ "$(sysctl -n hw.optional.arm64 2>/dev/null)" = 1 ] || missing+=(mac)
if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then missing+=(node); fi
if ! command -v ffmpeg >/dev/null 2>&1 || ! ffmpeg -hide_banner -filters 2>/dev/null | grep -Eq '^ *[^ ]+ +ass '; then missing+=(ffmpeg); fi
command -v ffprobe >/dev/null 2>&1 || missing+=(ffprobe)
[ -n "$system_python" ] || missing+=(python)
if [[ ! " ${missing[*]:-} " =~ " node " ]]; then
  node --input-type=module -e "const m = await import(process.argv[1]); process.exit(m.findBrowser() ? 0 : 1)" "$root/engine/lib/browser.mjs" || missing+=(browser)
fi
if [ ${#missing[@]} -gt 0 ]; then echo "MISSING ${missing[*]}"; exit 0; fi

if [ -x "$py" ] && [ -f "$marker" ] && [ "$(tr -d '\r\n' < "$marker")" = "$want" ]; then echo 'READY'; exit 0; fi
if [ $install -eq 0 ]; then echo 'NEEDS_SETUP'; exit 0; fi

failed() { echo "FAILED $1"; exit 0; }
mkdir -p "$base" "$models" || failed 'could not create the .916-video folder'
if [ ! -x "$py" ]; then "$system_python" -m venv "$venv" >/dev/null 2>&1 || failed 'could not create the Python environment'; fi
"$py" -m pip install --quiet --disable-pip-version-check -r "$requirements" >/dev/null 2>&1 || failed 'could not install the Python parts'
for i in 0 1; do
  model="$models/${names[$i]}"
  if [ -f "$model" ] && [ "$(sha "$model")" = "${hashes[$i]}" ]; then continue; fi
  curl -fsSL --proto '=https' -o "$model.part" "${urls[$i]}" || { rm -f "$model.part"; failed "could not download the model ${names[$i]}"; }
  if [ "$(sha "$model.part")" != "${hashes[$i]}" ]; then rm -f "$model.part"; failed "the model ${names[$i]} is not the expected file"; fi
  mv -f "$model.part" "$model"
done
printf '%s\n' "$want" > "$marker"
echo 'READY'
