# full.html(원본) -> 테마별 html. 레이아웃: 가운데 정렬 + 채널명 자리. 색: 테마 토큰 치환 + 테마 CSS
import json, sys
def rgb(h): h = h.lstrip("#"); return ",".join(str(int(h[i:i+2], 16)) for i in (0, 2, 4))
THEMES = {
 "A_violet": dict(name="딥 스페이스 바이올렛", bg="#0A0A1F", panel="#15153A", text="#F5F5FF", acc="#8B7BFF", acc2="#4F7CFF", accL="#C9C2FF", accD="#3B2FB8",
     grad="linear-gradient(90deg,#7B61FF,#4F8BFF)", glowA="rgba(123,97,255,.38)", glowB="rgba(79,139,255,.22)"),
 "B_mint": dict(name="민트 터미널", bg="#070B0A", panel="#0F1A17", text="#EFFFF8", acc="#3DFFB0", acc2="#1FBF85", accL="#A8FFD9", accD="#0E7A55",
     grad="linear-gradient(90deg,#3DFFB0,#C6FF4D)", glowA="rgba(61,255,176,.22)", glowB="rgba(198,255,77,.12)"),
 "C_aurora": dict(name="오로라 그라데이션", bg="#0C0914", panel="#1A1426", text="#FFF7FB", acc="#FF6FB5", acc2="#8A5CFF", accL="#FFC4E1", accD="#5B2BB8",
     grad="linear-gradient(90deg,#FF7AB6,#A66BFF,#5FA8FF)", glowA="rgba(166,107,255,.32)", glowB="rgba(255,122,182,.20)"),
 "D_electric": dict(light=1, name="일렉트릭 블루", bg="#F5F7FF", panel="#FFFFFF", text="#0E1330", acc="#4F46FF", acc2="#2F6BFF", accL="#5A6190", accD="#1C2A8C",
     grad="linear-gradient(90deg,#2F6BFF,#7A3DFF)", glowA="rgba(79,70,255,.30)", glowB="rgba(0,200,255,.28)"),
 "E_mint": dict(light=1, name="프레시 민트", bg="#F2FBF8", panel="#FFFFFF", text="#08201A", acc="#00B894", acc2="#00A37F", accL="#4E6E66", accD="#00664F",
     grad="linear-gradient(90deg,#00C9A7,#3FD45E,#B7E92E)", glowA="rgba(0,201,167,.30)", glowB="rgba(183,233,46,.30)"),
 "F_candy": dict(light=1, name="캔디 오로라", bg="#FCF8FF", panel="#FFFFFF", text="#1A1033", acc="#E0399B", acc2="#8B5CFF", accL="#6E6290", accD="#5B2BB8",
     grad="linear-gradient(90deg,#FF4FA3,#8B5CFF,#2FB6FF)", glowA="rgba(255,79,163,.26)", glowB="rgba(47,182,255,.28)"),
}
def build(key):
    T = THEMES[key]; s = open("full.html", encoding="utf-8").read()
    rep = [("#001824", T["bg"]), ("#0C2430", T["panel"]), ("#FCFCFC", T["text"]), ("#5AF0F0", T["acc"]), ("#A0FAFA", T["accL"]),
           ("#1BA6D9", T["acc2"]), ("#0A72A0", T["accD"]),
           ("rgba(160,250,250,", f"rgba({rgb(T['accL'])},"), ("rgba(90,240,240,", f"rgba({rgb(T['acc'])},"), ("rgba(27,166,217,", f"rgba({rgb(T['acc2'])},"),
           ("rgba(12,36,48,", f"rgba({rgb(T['panel'])},"), ("rgba(0,24,36,", f"rgba({rgb(T['bg'])},"),
           ("#0b1e28", "#121420"), ("#0b2532", "#151826"), ("#1d3a48", "#262A3A"), ("#2a5466", "#30354A"), ("#183644", "#22263A"), ("#0f3346", "#1A1D2E"), ("#04121a", "#07080D")]
    for a, b in rep: s = s.replace(a, b)
    s = s.replace('<div id="pill" class="abs">이번 주 AI 꿀팁</div>', '<div id="pill" class="abs"><span class="logo"></span>채널명</div>')
    s = s.replace('<div id="brand" class="abs"><b>신주일</b>의 AI 언박싱</div>', '<div id="brand" class="abs">AI 꿀팁 <b>#01</b></div>')
    s = s.replace('<span class="s">AI 툴을 대신 뜯어 봅니다</span><span class="b">신주일의 <span class="c">AI 언박싱</span></span>', '<span class="s">매주 쓸모 있는 AI 꿀팁</span><span class="b"><span class="c">채널명</span></span>')
    s = s.replace('typeTxt($("sq"), "신주일의 AI 언박싱"', 'typeTxt($("sq"), "채널명"').replace("프롬프트 생성기와 디자인 템플릿도 받아가세요", "구독하고 다음 꿀팁도 받아 가세요")
    s = s.replace("<title>챗GPT 닷츠편 숏츠 — 전체 시안 (센터 레이아웃)</title>", f"<title>챗GPT 닷츠편 — 테마 {T['name']}</title>")
    g = T["grad"]
    css = f"""
  /* ===== theme {key}: {T['name']} ===== */
  #glowA {{ background: radial-gradient(circle, {T['glowA']}, transparent 65%); }}
  #glowB {{ background: radial-gradient(circle, {T['glowB']}, transparent 65%); }}
  #pill {{ background: rgba({rgb(T['text'])},.08); color: {T['text']}; border: 1.5px solid rgba({rgb(T['accL'])},.35); padding: 0 26px 0 14px; font-weight: 800; letter-spacing: 0; backdrop-filter: blur(8px); }}
  #pill .logo {{ display: inline-block; width: 30px; height: 30px; border-radius: 50%; background: {g}; margin-right: 12px; vertical-align: -6px; box-shadow: 0 0 18px {T['glowA']}; }}
  #brand {{ color: rgba({rgb(T['text'])},.6); font-weight: 700; }} #brand b {{ color: {T['acc']}; }}
  .seg i {{ background: {g}; }}
  .label, .tline {{ left: 70px; width: 940px; text-align: center; }}
  .label .sq {{ border-radius: 50%; background: {g}; }}
  .tline span.in {{ font-weight: 900; }}
  .hl {{ color: {T['bg']}; }}
  .hl .bx {{ background: {g}; border-radius: 12px; box-shadow: 0 0 40px {T['glowA']}; }}
  .card {{ background: linear-gradient(160deg, rgba({rgb(T['panel'])},.82), rgba({rgb(T['bg'])},.78)); border: 1.5px solid rgba({rgb(T['accL'])},.22);
          box-shadow: 0 30px 90px rgba(0,0,0,.5), 0 0 0 1px rgba({rgb(T['acc'])},.08), inset 0 1px 0 rgba(255,255,255,.08); backdrop-filter: blur(14px); }}
  .corner {{ display: none; }}
  #capBox {{ background: {g}; box-shadow: 0 8px 30px {T['glowA']}; border-radius: 18px; }}
  .cw.on {{ color: {T['bg']}; }}
  #endBox {{ display: none; }} #endTitle {{ top: 640px; }} #endTitle .b {{ font-size: 140px; }}
  #endTitle .b .c {{ background: {g}; -webkit-background-clip: text; background-clip: text; color: transparent; }}
  #search {{ background: rgba({rgb(T['panel'])},.95); border: 2px solid rgba({rgb(T['acc'])},.5); }}
  #search .q {{ color: {T['text']}; }} #search .go {{ background: {g}; }}
  #tagline span {{ background: rgba({rgb(T['acc'])},.12); border-color: rgba({rgb(T['acc'])},.45); }}
"""
    if T.get("light"):
        ink = rgb(T["text"])
        for a in [f"rgba({rgb(T['accL'])},"]: s = s.replace(a, f"rgba({ink},")
        css += f"""
  /* light variant */
  #grid {{ background-image: radial-gradient(rgba({rgb(T['acc'])},.22) 2px, transparent 2.5px); background-size: 44px 44px; }}
  #glowA {{ width: 1100px; height: 1100px; left: -380px; top: 300px; }}
  #glowB {{ width: 1100px; height: 1100px; right: -380px; top: 900px; }}
  #vignette {{ background: radial-gradient(ellipse at 50% 45%, rgba(255,255,255,.55) 0%, rgba(255,255,255,0) 60%); }}
  #pill {{ background: #FFFFFF; border: 1.5px solid rgba({ink},.10); box-shadow: 0 6px 20px rgba({rgb(T['acc'])},.18); color: {T['text']}; }}
  #brand {{ color: rgba({ink},.55); }}
  .seg {{ background: rgba({ink},.08); }}
  .hl {{ color: #FFFFFF; }} .hl .bx {{ box-shadow: 0 10px 30px {T['glowA']}; }}
  .label {{ color: {T['acc']}; }}
  .card {{ background: rgba(255,255,255,.92); border: 1.5px solid rgba({ink},.07); box-shadow: 0 30px 80px {T['glowA'].replace('.3','.18').replace('.26','.16')}, 0 2px 0 rgba(255,255,255,.9) inset; backdrop-filter: none; }}
  .chan, .warn, .todo, .rule, .plan, .arow, .row, .task, .act, .mail, .glass {{ background: #FFFFFF !important; border-color: rgba({ink},.10) !important; box-shadow: 0 6px 18px rgba({ink},.06); }}
  .cw {{ text-shadow: none; }} .cw.on {{ color: #FFFFFF; }}
  #capBox {{ box-shadow: 0 10px 30px {T['glowA']}; }}
  .stamp {{ background: rgba(255,255,255,.9); }}
  #search {{ background: #FFFFFF; border: 2px solid rgba({rgb(T['acc'])},.35); box-shadow: 0 20px 60px {T['glowA']}; }}
  #tagline span {{ background: #FFFFFF; color: {T['text']}; border-color: rgba({rgb(T['acc'])},.35); }}
  #endTitle .s {{ color: rgba({ink},.6); }}
  .orb {{ background: radial-gradient(circle at 36% 32%, #FFFFFF 0%, #FFFFFF 10%, {T['acc2']} 55%, {T['accD']} 100%) !important; box-shadow: 0 0 40px {T['glowA']}, 0 0 100px {T['glowB']}; }}
  .orb::after {{ content: ""; position: absolute; inset: 0; border-radius: 50%; background: {T['grad']}; opacity: .55; mix-blend-mode: screen; }}
"""
    s = s.replace("</style>", css + "</style>", 1)
    L = json.load(open("assets/voice/lines_full.json", encoding="utf-8"))
    open(f"themes/{key}.html", "w", encoding="utf-8").write(s)
    open(f"themes/{key}_run.html", "w", encoding="utf-8").write(s.replace("__LINES__", json.dumps(L, ensure_ascii=False)).replace("url(assets/", "url(../assets/"))
for k in (sys.argv[1:] or THEMES): build(k); print("built", k)
