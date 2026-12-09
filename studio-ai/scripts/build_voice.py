# 줄별 wav -> voice_full.wav + lines.json (쉼 구간 + 음절 비례로 단어 타이밍 추정)
import wave, json, numpy as np
SR = 44100; GAP = 0.30; LEAD = 0.12
TEXT = [
 "컴퓨터를 꺼도, 챗GPT가 대신 일합니다.",
 "닷츠는 자기만의 클라우드 컴퓨터에서 쉬지 않고 일하는 AI 비서예요.",
 "이제 플러스 요금제에도 열렸어요.",
 "출근 전에 메일이랑 일정을 정리해 두게 시키세요. 아침엔 요약만 보면 됩니다.",
 "슬랙이나 팀즈로 말을 걸어도 되고, 전화로 시켜도 돼요.",
 "하는 일은 활동 화면에서 보이고, 언제든 멈출 수 있어요.",
 "켜는 법은, 컴퓨터에서 챗GPT 닷츠 화면을 열고, 이름과 모습만 정하면 끝. 휴대폰으론 만든 뒤에 대화할 수 있어요.",
 "일 맡기기 전에 규칙부터 정하세요. 읽기는 허용, 보내기 전엔 묻기, 삭제는 금지.",
 "결제는 매번 내가 승인해야 하고, 닷츠도 실수할 수 있으니 중요한 결과는 꼭 확인하세요.",
 "오늘 작은 일 하나부터 맡겨 보세요. 미루고 계셨다면, 오늘부터 AI 비서 시작해 보세요.",
]
def syl(w):
    w = w.replace("GPT", "지피티").replace("AI", "에이아이")
    return max(1, len([c for c in w if '가' <= c <= '힣']))
def analyze(a):
    hop = int(SR * 0.01); e = np.array([np.sqrt((a[k:k+hop]**2).mean()) for k in range(0, len(a)-hop, hop)])
    on = e > 0.02 * 32768; idx = np.where(on)[0]; s, t = idx[0], idx[-1]
    gaps = []; run = 0
    for k in range(s, t):
        if not on[k]: run += 1
        else:
            if run >= 8: gaps.append(((k-run)*0.01, k*0.01))
            run = 0
    return s*0.01, (t+1)*0.01, gaps
out = [np.zeros(int(LEAD*SR))]; T = LEAD; lines = []
for i, text in enumerate(TEXT, 1):
    w = wave.open(f"assets/voice/l{i}.wav"); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
    vs, ve, gaps = analyze(a)
    cs, ce = max(0, vs-0.05), min(len(a)/SR, ve+0.15)
    clip = a[int(cs*SR):int(ce*SR)].copy(); f = int(.01*SR); clip[:f] *= np.linspace(0,1,f); g = int(.06*SR); clip[-g:] *= np.linspace(1,0,g)
    words = text.split(); n = [syl(x) for x in words]; tot = sum(n)
    # 쉼표·마침표 뒤를 가장 가까운 쉼 구간에 맞춤
    bounds = [(0, vs)]; cum = 0; used = set()
    voiced = ve - vs
    for k, x in enumerate(words[:-1]):
        cum += n[k]
        if x[-1] in ",.":
            est = vs + voiced * cum / tot
            cand = [(abs((g0+g1)/2 - est), j) for j, (g0, g1) in enumerate(gaps) if j not in used]
            if cand:
                d, j = min(cand)
                if d < 0.6: used.add(j); bounds.append((k+1, gaps[j][1], gaps[j][0]))
    # segments
    segs = []
    for b in range(len(bounds)):
        k0, t0 = bounds[b][0], bounds[b][1]
        if b+1 < len(bounds): k1, t1 = bounds[b+1][0], bounds[b+1][2]
        else: k1, t1 = len(words), ve
        segs.append((k0, k1, t0, t1))
    base = T - cs; W = []
    for k0, k1, t0, t1 in segs:
        m = sum(n[k0:k1]); acc = t0
        for k in range(k0, k1):
            d = (t1 - t0) * n[k] / m; W.append([words[k], round(base+acc, 3), round(base+acc+d, 3)]); acc += d
    lines.append({"i": i, "start": round(T, 3), "end": round(T + len(clip)/SR, 3), "w": W})
    out.append(clip); T += len(clip)/SR
    if i < len(TEXT): out.append(np.zeros(int(GAP*SR))); T += GAP
full = np.concatenate(out)
ww = wave.open("assets/voice/voice_full.wav", "wb"); ww.setnchannels(1); ww.setsampwidth(2); ww.setframerate(SR)
ww.writeframes(np.clip(full, -32768, 32767).astype(np.int16).tobytes()); ww.close()
json.dump(lines, open("assets/voice/lines_full.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for l in lines: print(l["i"], l["start"], l["end"], " ".join(f"{x[0]}@{x[1]}" for x in l["w"]))
print("total", round(T, 2))
