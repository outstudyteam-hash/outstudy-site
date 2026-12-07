# Synthesises the UI sounds and a placeholder music bed (all made here from scratch, so no licence issues).
# Run: python3 scripts/make-sfx.py   -> public/sfx/*.wav
import numpy as np, wave, os
SR = 44100
out = os.path.join(os.path.dirname(__file__), "..", "public", "sfx")
os.makedirs(out, exist_ok=True)
t = lambda d: np.arange(int(SR * d)) / SR
def env(x, a=0.002, r=0.1):
    n = len(x); e = np.exp(-np.arange(n) / (SR * r)); k = max(1, int(SR * a)); e[:k] *= np.linspace(0, 1, k); return x * e
def save(name, x, peak=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    s = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    st = np.stack([s, s], 1).reshape(-1)
    with wave.open(os.path.join(out, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
rng = np.random.default_rng(7)
def click(d=0.06, f=2400):
    tt = t(d); return env(np.sin(2*np.pi*f*tt) * 0.6 + rng.normal(0, 1, len(tt)) * 0.5, 0.0005, 0.008)
def pad(x, d): y = np.zeros(int(SR*d)); y[:len(x)] += x[:len(y)]; return y
def at(base, x, s):
    i = int(SR*s); n = min(len(x), len(base)-i); base[i:i+n] += x[:n]; return base

# lock-click: two quick mechanical clicks
x = pad(click(0.05, 1800), 0.25); x = at(x, click(0.07, 1200) * 1.3, 0.06); save("lock-click.wav", x)
# tick: soft high blip
tt = t(0.08); save("tick.wav", env(np.sin(2*np.pi*3200*tt), 0.001, 0.015), 0.5)
# countdown: three beeps, 0.7 s apart (matches the demo's 3-2-1)
b = lambda f: env(np.sin(2*np.pi*f*t(0.18)), 0.003, 0.06)
x = pad(b(880), 1.8); x = at(x, b(880), 0.7); x = at(x, b(1320), 1.4); save("countdown.wav", x, 0.7)
# low-hit: sub boom with a pitch drop
tt = t(1.2); f = 55 + 70 * np.exp(-tt * 18); ph = 2*np.pi*np.cumsum(f)/SR
save("low-hit.wav", env(np.sin(ph) + 0.15*rng.normal(0,1,len(tt))*np.exp(-tt*40), 0.001, 0.35))
# coin: two bright tones
x = pad(env(np.sin(2*np.pi*1568*t(0.1)), 0.001, 0.05), 0.5); x = at(x, env(np.sin(2*np.pi*2093*t(0.4)) + 0.3*np.sin(2*np.pi*4186*t(0.4)), 0.001, 0.12), 0.07); save("coin.wav", x, 0.6)
# rise: filtered upward sweep
tt = t(1.4); f = 200 * (2 ** (tt * 2.4)); ph = 2*np.pi*np.cumsum(f)/SR
save("rise.wav", np.sin(ph) * (tt/1.4)**2 * np.exp(-np.maximum(0, tt-1.3)*30), 0.5)
# buzz: phone vibration on a desk
tt = t(0.9); buzz = (np.sign(np.sin(2*np.pi*150*tt)) * 0.5 + np.sin(2*np.pi*300*tt) * 0.5) * ((tt % 0.45) < 0.32)
save("buzz.wav", buzz * np.exp(-tt * 0.5), 0.5)

# placeholder music bed: 120 BPM, low kick, offbeat hats, a bass pulse. 64 s.
D = 64.0; bed = np.zeros(int(SR*D)); beat = 0.5
kick = (lambda tt: np.sin(2*np.pi*np.cumsum(45 + 90*np.exp(-tt*30))/SR) * np.exp(-tt*7))(t(0.45))
hat = env(np.diff(rng.normal(0, 1, int(SR*0.06)+1)), 0.0005, 0.012) * 0.25
bassnotes = [41.2, 41.2, 49.0, 36.7]
for i in range(int(D/beat)):
    s = i*beat; bed = at(bed, kick, s); bed = at(bed, hat, s + beat/2)
    if i % 2 == 0:
        n = bassnotes[(i//8) % 4]; tt = t(beat*1.9)
        bed = at(bed, 0.35*np.sin(2*np.pi*n*tt)*np.minimum(1, tt*20)*np.exp(-tt*1.2), s)
# a quiet pad chord for warmth
tt = t(D); bed += 0.04*(np.sin(2*np.pi*164.8*tt)+np.sin(2*np.pi*196*tt)+np.sin(2*np.pi*246.9*tt))*(0.6+0.4*np.sin(2*np.pi*tt/8))
save("bed-placeholder.wav", bed, 0.8)
print("sfx written to", os.path.abspath(out))
