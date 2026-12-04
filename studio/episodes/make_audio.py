"""python3 episodes/make_audio.py 2 3 4 5 → TTS + loudness normalize + timing json"""
import json, os, re, subprocess, sys, urllib.request, wave
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from lines import EP, EP2, DICT
V2 = '--v2' in sys.argv
DI = '--dict' in sys.argv
SRC = DICT if DI else EP2 if V2 else EP
FPS = 30
def tts(l, path):
    body = {"voice_id": l["voice"], "text": l["text"], "model": "ssfm-v30", "language": "kor",
            "prompt": {"emotion_type": "preset", "emotion_preset": l["emotion"], "emotion_intensity": l["int"]},
            "output": {"audio_format": "wav", "audio_tempo": l["tempo"]}}
    req = urllib.request.Request("https://api.typecast.ai/v1/text-to-speech", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "X-API-KEY": "dummy"})
    open(path, "wb").write(urllib.request.urlopen(req, timeout=90).read())
def timing(path, text):
    w = wave.open(path); sr = w.getframerate(); ch = w.getnchannels()
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float)
    if ch > 1: x = x.reshape(-1, ch).mean(1)
    x /= 32768; hop = sr // FPS; n = len(x) // hop
    rms = np.array([np.sqrt(np.mean(x[i*hop:(i+1)*hop] ** 2)) for i in range(n)])
    env = np.clip(rms / (np.percentile(rms, 95) + 1e-9), 0, 1); voiced = env > 0.12
    chunks = []; i = 0
    while i < n:
        if voiced[i]:
            j = i
            while j < n and (voiced[j] or (j + 5 < n and voiced[j:j+5].any())): j += 1
            chunks.append([i, j]); i = j
        else: i += 1
    segs = [s.strip() for s in re.split(r"(?<=[,.?!])\s+", text) if s.strip()]
    if len(chunks) != len(segs):
        chunks = [[chunks[0][0], chunks[-1][1]]] if chunks else [[0, n]]; segs = [text]
    words = []
    for (a, b), seg in zip(chunks, segs):
        ws = seg.split(); wt = [len(re.sub(r"[^가-힣0-9A-Za-z]", "", s)) + 0.6 for s in ws]; tot = sum(wt); t = a
        for s, k in zip(ws, wt):
            dd = (b - a) * k / tot; words.append({"w": s, "s": int(round(t)), "e": int(round(t + dd))}); t += dd
    return {"dur": n, "env": [round(float(v), 2) for v in env], "words": words}
for ep in [int(a) for a in sys.argv[1:] if a.isdigit()]:
    out = f"video/public/ep{ep}"; os.makedirs(out + "_orig", exist_ok=True); os.makedirs(out, exist_ok=True)
    T = {}
    for l in SRC[ep]:
        raw = f"{out}_orig/{l['id']}.wav"
        if not os.path.exists(raw): tts(l, raw)
        dst = f"{out}/{l['id']}.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", "loudnorm=I=-18:TP=-2:LRA=7,alimiter=limit=0.8",
                        "-ar", "44100", dst], check=True)
        T[l["id"]] = timing(dst, l["text"]); print(ep, l["id"], T[l["id"]]["dur"])
    json.dump(T, open(f"video/src/etiquette/ep{ep}{'d' if DI else 'v2' if V2 else ''}-timing.json", "w"), ensure_ascii=False)
