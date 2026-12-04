"""Person cutout with MediaPipe Selfie Segmenter.
Usage: matte.py video model start end output.json [mask_folder]
Without a folder, it only checks 10 frames per second for a person.
With a folder, it writes one gray 1080x1920 PNG per frame at 30 fps (white = person)."""
import json
import os
import subprocess
import sys

import cv2
import mediapipe as mp
import numpy as np

video, model, start, end, output = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
folder = sys.argv[6] if len(sys.argv) > 6 else None
FPS, W, H = (30 if folder else 10), 540, 960
count = round((end - start) * FPS)
reader = subprocess.Popen(["ffmpeg", "-v", "error", "-nostdin", "-ss", f"{start:.4f}", "-i", video, "-frames:v", str(count),
                           "-vf", f"fps={FPS},scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
with open(model, "rb") as f:
    options = mp.tasks.vision.ImageSegmenterOptions(base_options=mp.tasks.BaseOptions(model_asset_buffer=f.read()),
                                                    running_mode=mp.tasks.vision.RunningMode.VIDEO, output_confidence_masks=True)
frames, person, tops, last = 0, 0, [], None
if folder:
    os.makedirs(folder, exist_ok=True)
with mp.tasks.vision.ImageSegmenter.create_from_options(options) as segmenter:
    while True:
        data = reader.stdout.read(W * H * 3)
        if len(data) < W * H * 3:
            break
        image = np.frombuffer(data, np.uint8).reshape(H, W, 3)
        mask = segmenter.segment_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(image)), int(frames * 1000 / FPS)).confidence_masks[0].numpy_view().squeeze()
        mask = np.clip((mask - 0.35) / 0.4, 0, 1)  # values tested in phase 0
        if mask.mean() > 0.03:
            person += 1
            rows = np.where((mask > 0.5).mean(axis=1) > 0.01)[0]
            if len(rows):
                tops.append(int(rows[0]) * 2)
        if folder:
            big = cv2.resize(mask, (1080, 1920), interpolation=cv2.INTER_LINEAR)
            ok, png = cv2.imencode(".png", (big * 255).astype(np.uint8))
            # Written with open() because cv2.imwrite fails on folders with accents on Windows.
            with open(os.path.join(folder, f"{frames:04d}.png"), "wb") as f:
                f.write(png.tobytes())
            last = png
        frames += 1
reader.wait()
# The video can end a frame early; the last mask is repeated so every frame has one.
while folder and last is not None and frames < count:
    with open(os.path.join(folder, f"{frames:04d}.png"), "wb") as f:
        f.write(last.tobytes())
    frames += 1
with open(output, "w", encoding="utf-8") as f:
    json.dump({"frames": frames, "person": person, "top": int(np.median(tops)) if tops else None}, f)
