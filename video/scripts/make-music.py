# Composes the Outstudy score from scratch (no samples, no third-party audio, so there is nothing to license).
# One track per cut, arranged around that cut's scenes so the music moves with the edit:
#   hook: tense, filtered, ticking  ->  problem: the pulse comes in  ->  logo: the drop (full groove + crash)
#   features: bright house-pop groove, a short fill into every new chapter  ->  "quit early = zero": the music cuts out
#   recap: lift with a lead melody  ->  end card: last bars, final chord rings out.
# 120 BPM, A minor / C major (Am F C G). Every scene lasts whole seconds, so every cut lands on a beat.
# Run: python3 scripts/make-music.py   (reads scripts/.cuts.json, written by `npm run prepare-assets`)
#   -> public/music/score-<cut>.wav
import json, os, wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
BPM = 120
BEAT = 60 / BPM
root = os.path.join(os.path.dirname(__file__), "..")
out = os.path.join(root, "public", "music")
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(11)

def lp(x, f, order=2): return sosfilt(butter(order, min(f, SR / 2 - 100) / (SR / 2), "low", output="sos"), x)
def hp(x, f, order=2): return sosfilt(butter(order, f / (SR / 2), "high", output="sos"), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo / (SR / 2), hi / (SR / 2)], "band", output="sos"), x)
def tt(d): return np.arange(int(SR * d)) / SR
def midi(n): return 440 * 2 ** ((n - 69) / 12)

def saw(f, d, voices=1, detune=0.0):
    t = tt(d); y = np.zeros_like(t)
    for v in range(voices):
        fv = f * (1 + detune * (v - (voices - 1) / 2) / max(1, voices - 1))
        ph = rng.random()
        nh = int(min(40, (SR / 2) / fv))  # band-limited
        for h in range(1, nh + 1):
            y += np.sin(2 * np.pi * (fv * h * t + ph * h)) / h
    return y / voices * 0.6

def adsr(n, a=0.005, d=0.1, s=0.6, r=0.1):
    e = np.ones(n) * s
    A = max(1, int(a * SR)); D = max(1, int(d * SR)); R = max(1, int(r * SR))
    e[:A] = np.linspace(0, 1, A)[:n]
    if A < n: e[A:A + D] = np.linspace(1, s, D)[: max(0, min(D, n - A))]
    if n > R: e[-R:] *= np.linspace(1, 0, R)
    return e

# ---- instruments ----
def kick():
    t = tt(0.45); f = 48 + 110 * np.exp(-t * 30); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7) + 0.25 * hp(rng.normal(0, 1, len(t)), 3000) * np.exp(-t * 200)
def clap():
    t = tt(0.3); n = rng.normal(0, 1, len(t)); e = np.zeros_like(t)
    for o in (0, 0.012, 0.024): e += (t >= o) * np.exp(-np.maximum(0, t - o) * 60) * 0.6
    e += (t >= 0.03) * np.exp(-np.maximum(0, t - 0.03) * 14)
    return bp(n, 900, 4000) * e * 0.8
def hat(open_=False):
    t = tt(0.25 if open_ else 0.05); return hp(rng.normal(0, 1, len(t)), 7000) * np.exp(-t * (14 if open_ else 90)) * 0.35
def pluck(f, d=0.22):
    t = tt(d); y = saw(f, d, 2, 0.008) * np.exp(-t * 16)
    return lp(y, 2600) * 0.9
def bass(f, d):
    y = saw(f, d, 1) * 0.6 + np.sin(2 * np.pi * f * tt(d)) * 0.7
    return lp(y, 420) * adsr(len(y), 0.004, 0.08, 0.7, 0.03)
def pad(notes, d, cutoff=1800):
    y = sum(saw(midi(n), d, 3, 0.012) for n in notes)
    return lp(y, cutoff) * adsr(int(SR * d), 0.08, 0.3, 0.8, 0.25) * 0.35
def bell(f, d=0.5):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t) + 0.12 * np.sin(2 * np.pi * f * 3.01 * t)) * np.exp(-t * 5) * 0.5
def crash():
    t = tt(2.2); return hp(rng.normal(0, 1, len(t)), 4000) * np.exp(-t * 2.2) * 0.35
def riser(d):
    t = tt(d); n = rng.normal(0, 1, len(t)); y = np.zeros_like(t); blk = 2048
    for i in range(0, len(t), blk):
        c = 400 + 5000 * (i / len(t)) ** 2
        y[i:i + blk] = bp(n[i:i + blk + 0], c * 0.7, min(c * 1.4, SR / 2 - 200))[: len(y[i:i + blk])]
    return y * (t / d) ** 2 * 0.3

# chords, one bar (4 beats) each: Am F C G
CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55, 60], [55, 59, 62]]
ROOTS = [45, 41, 48, 43]
MELODY = [76, 74, 72, 74, 76, 79, 76, 72]  # recap/outro hook, 8ths over two beats each

def place(buf, x, s, g=1.0, pan=0.0):
    i = int(round(s * SR))
    if i >= len(buf) or i + len(x) <= 0: return
    j = max(0, -i); x = x[j:]; i = max(0, i); n = min(len(x), len(buf) - i)
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    buf[i:i + n, 0] += x[:n] * g * l * 1.414; buf[i:i + n, 1] += x[:n] * g * r * 1.414

ROLE = {1: "hook", 2: "problem", 3: "drop", 6: "break", 12: "lift", 13: "outro"}

def compose(name, items):
    total = sum(s for _, s in items)
    N = int(SR * (total + 1.5))
    drums, music, side = np.zeros((N, 2)), np.zeros((N, 2)), np.ones(N)
    t0 = 0.0
    for idx, (bid, secs) in enumerate(items):
        role = ROLE.get(bid, "groove")
        nxt = items[idx + 1][0] if idx + 1 < len(items) else None
        nb = int(round(secs / BEAT))
        for k in range(nb):
            t = t0 + k * BEAT
            gbeat = int(round(t / BEAT)); bar = gbeat // 4; inbar = gbeat % 4
            ch = CHORDS[bar % 4]; rt = ROOTS[bar % 4]
            last = k >= nb - 1
            if role == "hook":
                place(drums, hat(), t, 0.5, 0.3); place(drums, hat(), t + BEAT / 2, 0.3, -0.3)
                if inbar == 0: place(music, pad(ch, BEAT * 4, 500), t, 0.9)
                place(music, bell(midi(ch[-1] + 12), 0.25), t, 0.10 + 0.05 * k, 0.2)
            elif role == "problem":
                place(drums, kick(), t, 0.7); place(drums, hat(), t + BEAT / 2, 0.4, 0.3)
                for m in range(int(0.45 * SR)): pass
                if inbar == 0: place(music, pad(ch, BEAT * 4, 900), t, 0.9)
                place(music, bass(midi(rt), BEAT * 0.9), t, 0.6)
            elif role == "break":
                if k == 0: place(music, pad([45, 52, 57], secs, 600), t, 1.1)
                if k == nb - 2: place(music, riser(BEAT * 2), t, 0.9)
            else:  # drop, groove, lift, outro: the full groove
                full = not (role == "outro" and k >= nb - 4)
                if full:
                    place(drums, kick(), t, 0.85); side_i = int(t * SR); L = int(0.22 * SR)
                    side[side_i:side_i + L] = np.minimum(side[side_i:side_i + L], 1 - 0.55 * np.exp(-np.arange(min(L, N - side_i)) / (0.07 * SR)))
                    if inbar in (1, 3): place(drums, clap(), t, 0.75)
                    place(drums, hat(True), t + BEAT / 2, 0.45, -0.25); place(drums, hat(), t + BEAT / 4, 0.25, 0.35); place(drums, hat(), t + 3 * BEAT / 4, 0.25, 0.35)
                    place(music, bass(midi(rt), BEAT * 0.45), t + BEAT / 2, 0.62)
                    # 16th arpeggio, ping-pong
                    for q in range(4):
                        n = ch[(gbeat * 4 + q) % len(ch)] + 12
                        place(music, pluck(midi(n)), t + q * BEAT / 4, 0.34, 0.45 if q % 2 else -0.45)
                if inbar == 0: place(music, pad(ch, BEAT * 4 if full else secs - k * BEAT, 2600 if role != "drop" else 1800), t, 0.95)
                if role in ("lift", "outro") and full:
                    for q in range(2):
                        place(music, bell(midi(MELODY[(gbeat * 2 + q) % len(MELODY)]), 0.45), t + q * BEAT / 2, 0.32, 0.1)
                # a short fill into the next chapter (signals "new section")
                if last and nxt is not None and ROLE.get(nxt) != "break":
                    for q in (2, 3): place(drums, clap(), t + q * BEAT / 4, 0.35 + 0.1 * q)
            # riser into the drop, and the crash on it
            if nxt is not None and ROLE.get(nxt) == "drop" and k == nb - 2: place(music, riser(BEAT * 2), t, 1.0)
            if role == "drop" and k == 0: place(music, crash(), t, 1.0)
            if role == "outro" and k == nb - 4:
                place(music, pad(ch, secs - k * BEAT + 1.2, 2400), t, 0.9); place(music, crash(), t, 0.8); place(drums, kick(), t, 1.0)
        t0 += secs
    music[:, 0] *= side; music[:, 1] *= side
    mix = drums * 0.9 + music
    # gentle glue: soft-clip, then normalise to -1 dBFS
    mix = np.tanh(mix * 0.9)
    mix /= np.max(np.abs(mix)) + 1e-9; mix *= 0.89
    end = int(SR * total); fade = int(SR * 0.6)
    mix = mix[: end + int(SR * 0.1)]
    s = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
    with wave.open(os.path.join(out, f"score-{name}.wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(s.reshape(-1).tobytes())
    print(f"score-{name}.wav: {total:.0f} s, {len(items)} scenes")

cuts = json.load(open(os.path.join(os.path.dirname(__file__), ".cuts.json")))
for name, items in cuts.items():
    compose(name.lower(), [(i["id"], i["seconds"]) for i in items])
