"""Write each spoken word with its time. Usage: transcribe.py video output.json [names]"""
import json
import os
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

video, output = sys.argv[1], sys.argv[2]
names = sys.argv[3] if len(sys.argv) > 3 else ""
# FFmpeg decodes the sound: faster-whisper could not open videos with the installed PyAV.
raw = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", video, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                     capture_output=True, check=True).stdout
audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
model = WhisperModel(os.environ.get("VIDEO916_WHISPER", "medium"), device="cpu", compute_type="int8")
segments, info = model.transcribe(audio, word_timestamps=True, vad_filter=True, hotwords=names or None)

energy = np.array([np.sqrt((audio[i:i + 160] ** 2).mean()) for i in range(0, max(0, len(audio) - 160), 160)])
limit = energy.max() * 0.06 if len(energy) else 0


def sound_start(start, end):
    """Move a start forward to the first sound (4 windows of 10 ms), never past the word."""
    for k in range(int(start * 100), max(int(start * 100), int(end * 100) - 4)):
        if (energy[k:k + 4] > limit).all():
            return max(start, k / 100)
    return start


words = []
for segment in segments:
    for w in segment.words or []:
        start, end = float(w.start), float(w.end)
        if not words or start - words[-1]["end"] > 0.3:
            start = sound_start(start, end)
        words.append({"id": f"w{len(words) + 1}", "text": w.word.strip(), "start": round(start, 3), "end": round(end, 3), "confidence": round(float(w.probability), 2)})
with open(output, "w", encoding="utf-8") as f:
    json.dump(words, f, ensure_ascii=False)
