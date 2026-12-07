# Records the voiceover with Kokoro (an open, Apache-licensed neural voice that runs offline), from the `vo` and `voShort`
# lines in src/script.ts. Each line is fitted to its scene: if it runs long, it's read a little faster (never more than 1.3x).
#   public/voice/vo-XX.wav        the master line
#   public/voice/vo-XX-short.wav  the shorter line, for cuts where that scene is shorter
# Run: npm run voice   (needs: pip install kokoro-onnx soundfile, and the two model files in ~/tts or $KOKORO_DIR:
#   https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
#   https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin)
# To use your own recording instead, drop a vo-XX.wav into public/voice and skip this script.
import json, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

VOICE, LANG = os.environ.get("VOICE", "af_heart"), "en-us"
BASE_SPEED = 1.08
LEAD, TAIL = 0.2, 0.25  # seconds of room at the start and end of each scene
root = os.path.join(os.path.dirname(__file__), "..")
out = os.path.join(root, "public", "voice"); os.makedirs(out, exist_ok=True)
mdir = os.environ.get("KOKORO_DIR", os.path.expanduser("~/tts"))
k = Kokoro(os.path.join(mdir, "kokoro-v1.0.onnx"), os.path.join(mdir, "voices-v1.0.bin"))

beats = json.load(open(os.path.join(os.path.dirname(__file__), ".beats.json")))  # written by `npm run prepare-assets`
lines = {b["id"]: (b["end"] - b["start"], b["vo"], b.get("voShort")) for b in beats}
cuts = json.load(open(os.path.join(os.path.dirname(__file__), ".cuts.json")))
shortest = {}
for name, items in cuts.items():
    for it in items: shortest[it["id"]] = min(shortest.get(it["id"], 99), it["seconds"])

def trim(x, sr):
    a = np.abs(x); idx = np.where(a > 0.01)[0]
    if not len(idx): return x
    return x[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.08 * sr)]

def say(text, room):
    speed = BASE_SPEED
    while True:
        x, sr = k.create(text, voice=VOICE, speed=speed, lang=LANG)
        x = trim(x, sr); d = len(x) / sr
        if d <= room or speed >= 1.3: return x, sr, d, speed
        speed = min(1.3, speed * (d / room) * 1.02)

report = []
for bid, (secs, vo, short) in sorted(lines.items()):
    for text, room, suffix in [(vo, secs - LEAD - TAIL, ""), (short, shortest.get(bid, secs) - LEAD - TAIL, "-short")]:
        if not text: continue
        x, sr, d, speed = say(text, room)
        x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
        sf.write(os.path.join(out, f"vo-{bid:02d}{suffix}.wav"), x, sr)
        ok = "ok" if d <= room + 0.01 else "TOO LONG"
        report.append(f"vo-{bid:02d}{suffix}: {d:.2f}s of {room:.2f}s, speed {speed:.2f} {ok}")
        if suffix == "" and short is None and shortest.get(bid, secs) < secs and d > shortest[bid] - LEAD - TAIL:
            report.append(f"  note: beat {bid} is {shortest[bid]}s in a short cut; the line will be cut off there (add a voShort)")
print("\n".join(report))
