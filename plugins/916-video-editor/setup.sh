#!/bin/bash
# Prepares the 916 video editor plugin on a Mac. It never touches the brand (profile folder) or video projects.
# The Mac twin of setup.ps1: it prints the same lines.
# Without --install it only checks, and prints one line:
#   READY            everything is in place
#   MISSING <names>  programs to install first (mac, node, ffmpeg, ffprobe, python, edge)
#   NEEDS_SETUP      the Python parts and models are not here yet; run again with --install (about 600 MB, a few minutes)
# With --install it installs the Python parts and models into ~/.916-video, then prints READY, or FAILED <reason>.
# "mac" in MISSING means this Mac cannot run the Python parts: they need an Apple chip (M1 or later) and macOS 14 or later.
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
py="$venv/bin/python3"
models="$base/models"
marker="$base/ready.txt"

names=(selfie_segmenter.tflite hand_landmarker.task)
hashes=(191AC9529AE506EE0BEEFA6B2C945A172DAB9D07D1E802A290A4E4038226658B FBC2A30080C3C557093B5DDFC334698132EB341044CCEE322CCF8BCF3607CDE1)
urls=(https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite
      https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task)
hash_of() { shasum -a 256 "$1" | cut -d' ' -f1 | tr '[:lower:]' '[:upper:]'; }
# The marker names what was installed: a new requirements file or model means setting up again.
requirements="$root/requirements.txt"
want="$(hash_of "$requirements") ${hashes[*]}"

missing=()
mac_major="$(sw_vers -productVersion 2>/dev/null | cut -d. -f1)"
if [ "$(uname -s)" != Darwin ] || [ "$(uname -m)" != arm64 ] || [ "${mac_major:-0}" -lt 14 ]; then missing+=(mac); fi
for program in node ffmpeg ffprobe; do command -v "$program" >/dev/null 2>&1 || missing+=("$program"); done
if command -v node >/dev/null 2>&1 && [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then missing+=(node); fi
# The Python parts need Python 3.12 or 3.13. The one that comes with macOS is older.
python=""
for candidate in python3.13 python3.12 python3; do
  if command -v "$candidate" >/dev/null 2>&1 && "$candidate" -c 'import sys; sys.exit(0 if (3, 12) <= sys.version_info[:2] <= (3, 13) else 1)' 2>/dev/null; then python="$candidate"; break; fi
done
[ -n "$python" ] || missing+=(python)
edge=""
for dir in /Applications "$HOME/Applications"; do
  for app in "Microsoft Edge.app/Contents/MacOS/Microsoft Edge" "Google Chrome.app/Contents/MacOS/Google Chrome"; do
    [ -z "$edge" ] && [ -x "$dir/$app" ] && edge="$dir/$app"
  done
done
[ -n "$edge" ] || missing+=(edge)
if [ ${#missing[@]} -gt 0 ]; then echo "MISSING $(printf '%s\n' "${missing[@]}" | awk '!seen[$0]++' | paste -sd' ' -)"; exit 0; fi

if [ -x "$py" ] && [ -f "$marker" ] && [ "$(tr -d '\r\n' < "$marker")" = "$want" ]; then echo READY; exit 0; fi
if [ $install -eq 0 ]; then echo NEEDS_SETUP; exit 0; fi

failed() { echo "FAILED $1"; exit 0; }
mkdir -p "$base" "$models" || failed 'could not make the .916-video folder'
if [ ! -x "$py" ]; then "$python" -m venv "$venv" || failed 'could not create the Python environment'; fi
"$py" -m pip install --quiet --disable-pip-version-check -r "$requirements" || failed 'could not install the Python parts'
for i in 0 1; do
  model="$models/${names[$i]}"
  if [ -f "$model" ] && [ "$(hash_of "$model")" = "${hashes[$i]}" ]; then continue; fi
  temp="$model.part"
  curl -fsSL --proto '=https' -o "$temp" "${urls[$i]}" || { rm -f "$temp"; failed "could not download the model ${names[$i]}"; }
  if [ "$(hash_of "$temp")" != "${hashes[$i]}" ]; then rm -f "$temp"; failed "the model ${names[$i]} is not the expected file"; fi
  mv -f "$temp" "$model"
done
printf '%s\n' "$want" > "$marker"
echo READY
