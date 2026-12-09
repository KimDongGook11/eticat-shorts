# cues.json(장면 코드에서 뽑은 효과음 시각) -> 합성 효과음 + 음성 믹스
import numpy as np, wave, json, sys
SR = 44100; rng = np.random.default_rng(20261209)
C = json.load(open("assets/sfx/cues.json")); DUR = C["total"]
def lp(x, k):
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc += k * (v - acc); y[i] = acc
    return y
def sweep(f, n): return np.sin(2*np.pi*np.cumsum(f)/SR)
def whoosh(d=0.35):
    n = int(d*SR); x = rng.standard_normal(n); t = np.linspace(0, 1, n); k = 0.02 + 0.25*np.sin(np.pi*t)**2
    y = np.zeros(n); acc = 0.0
    for i in range(n): acc += k[i]*(x[i]-acc); y[i] = acc
    return y*np.sin(np.pi*t)**1.5*2.2
def swish(): return whoosh(0.18)*0.8
def tick(): t = np.arange(int(.05*SR))/SR; return np.sin(2*np.pi*2600*t)*np.exp(-t*90)*0.6
def pop(): t = np.arange(int(.12*SR))/SR; return sweep(900*np.exp(-t*18)+250, len(t))*np.exp(-t*30)*0.8
def click(): n = int(.03*SR); return rng.standard_normal(n)*np.exp(-np.arange(n)/SR*250)*0.5
def stamp(): t = np.arange(int(.35*SR))/SR; return sweep(110*np.exp(-t*6)+45, len(t))*np.exp(-t*9) + lp(rng.standard_normal(len(t)), 0.3)*np.exp(-t*40)*0.8
def boom(): t = np.arange(int(1.2*SR))/SR; return sweep(70*np.exp(-t*2)+30, len(t))*np.exp(-t*3)*1.1 + lp(rng.standard_normal(len(t)), 0.05)*np.exp(-t*4)*0.6
def poweroff(): t = np.arange(int(.35*SR))/SR; return sweep(700*np.exp(-t*9)+60, len(t))*np.exp(-t*7)*0.45
def chime(): t = np.arange(int(.6*SR))/SR; return (np.sin(2*np.pi*880*t)+0.5*np.sin(2*np.pi*1320*t)+0.25*np.sin(2*np.pi*1760*t))*np.exp(-t*5)*0.35
def notify(): t = np.arange(int(.35*SR))/SR; return (np.sin(2*np.pi*1046*t)*(t<.12) + np.sin(2*np.pi*1568*t)*(t>=.1))*np.exp(-t*8)*0.4
def type_(d):
    out = np.zeros(int(d*SR))
    for k in np.arange(0, max(0.01, d-0.03), 0.055):
        s = click()*0.5; i = int((k+rng.uniform(0, .015))*SR)
        if i < len(out): out[i:i+len(s)] += s[:len(out)-i]
    return out
def riser(d=0.6): n = int(d*SR); t = np.linspace(0, 1, n); return sweep(200+900*t**2, n)*t**2*0.25
def ring(d=1.2):
    t = np.arange(int(d*SR))/SR; gate = ((t % 0.4) < 0.25).astype(float)
    return (np.sin(2*np.pi*1200*t)+np.sin(2*np.pi*1500*t))*0.12*gate*(1+0.5*np.sign(np.sin(2*np.pi*20*t)))
GEN = {"whoosh": lambda d: whoosh(.4), "swish": lambda d: swish(), "tick": lambda d: tick(), "pop": lambda d: pop(), "click": lambda d: click(),
       "stamp": lambda d: stamp(), "boom": lambda d: boom(), "poweroff": lambda d: poweroff(), "chime": lambda d: chime(), "notify": lambda d: notify(),
       "type": lambda d: type_(d or .6), "riser": lambda d: riser(d or .6), "ring": lambda d: ring(d or 1.2)}
out = np.zeros(int(DUR*SR))
for n, t, g, d in C["cues"]:
    x = GEN[n](d); i = int(max(0, t)*SR); e = min(len(out), i+len(x)); out[i:e] += x[:e-i]*g
out /= max(1, np.abs(out).max()/0.9)
v = wave.open(sys.argv[1]); a = np.frombuffer(v.readframes(v.getnframes()), np.int16).astype(np.float32)/32768
voice = np.zeros(len(out)); voice[:min(len(a), len(out))] = a[:len(out)]
# 음성 구간에서 효과음 살짝 낮춤(덕킹)
env = np.convolve((np.abs(voice) > 0.02).astype(float), np.ones(int(.15*SR))/int(.15*SR), "same")
mix = voice + out*0.34*(1-0.35*np.clip(env*3, 0, 1))
mix /= max(1, np.abs(mix).max()/0.95)
w = wave.open(sys.argv[2], "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1)*32767).astype(np.int16).tobytes()); w.close()
print("mixed", len(C["cues"]), "cues,", round(DUR, 2), "s")
