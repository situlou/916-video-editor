"""Find the open hand in part of a prepared 1080x1920 video.
Usage: hands.py video model start end output.json
Writes [[seconds, x, y, size], ...] in 1080x1920 pixels for each tenth of a second with a hand."""
import json
import subprocess
import sys

import mediapipe as mp
import numpy as np

video, model, start, end, output = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
W, H, FPS = 540, 960, 10
raw = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-ss", f"{start:.3f}", "-t", f"{end - start:.3f}", "-i", video,
                      "-vf", f"fps={FPS},scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
with open(model, "rb") as f:
    options = mp.tasks.vision.HandLandmarkerOptions(base_options=mp.tasks.BaseOptions(model_asset_buffer=f.read()),
                                                    running_mode=mp.tasks.vision.RunningMode.VIDEO, num_hands=2,
                                                    min_hand_detection_confidence=0.4, min_tracking_confidence=0.4)
found = []
with mp.tasks.vision.HandLandmarker.create_from_options(options) as finder:
    for i, frame in enumerate(frames):
        result = finder.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(frame)), int(i * 1000 / FPS))
        best = None
        for hand in result.hand_landmarks:
            palm = [hand[k] for k in (0, 5, 9, 13, 17)]
            x, y = sum(p.x for p in palm) / 5, sum(p.y for p in palm) / 5
            size = max(abs(hand[0].y - hand[9].y), abs(hand[5].x - hand[17].x)) * H  # in 960 pixels
            if best is None or size > best[3]:
                best = (x * 1080, y * 1920, 0, size * 2)
        if best:
            found.append([round(start + i / FPS, 3), round(best[0], 1), round(best[1], 1), round(best[3], 1)])
with open(output, "w", encoding="utf-8") as f:
    json.dump({"samples": len(frames), "found": found}, f)
