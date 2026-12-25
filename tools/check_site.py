#!/usr/bin/env python3
# ═══════════════════════════════════════════════
# 網站靜態檢查（不用開瀏覽器）：檢視網站時先跑這個，再用瀏覽器看畫面
#   python3 tools/check_site.py
# 檢查項目
#   1. 語系檔：zh-TW 和 en 的 key 一致、程式裡用到的 key 都存在
#   2. 練習資料：meta.json 必填欄位、中英文都有、short 中文 8 個字以內、分類合法、有縮圖
#   3. 設計規範：元件 CSS 不寫死顏色（tokens.css 以外）、沒有圓角、不用已移除的 token
#   4. 連結：頁面裡連到的 .html 檔都存在
#   5. 會動的圖示：資料裡用到的 icon 都有存在 icons/<名稱>-light.svg
#   3d. 元件包：kit/<元件>/style.css 不寫死顏色、沒有圓角
#   3e. 共用 token 一致：網站、元件包、每個練習的顏色變數數值相同；成功狀態不能用強調色
#   6. 分享：顯示中的練習都有分享圖 og.jpg／og-en.jpg 和最新的分享頁 share/<練習>/；隱藏的練習沒有分享頁
# 有問題時列出來並回傳 1；全部通過回傳 0
# ═══════════════════════════════════════════════
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
problems = []
def bad(msg): problems.append(msg)

# ── 1. 語系檔 ──
zh = json.loads((ROOT / 'locales/zh-TW.json').read_text(encoding='utf-8'))
en = json.loads((ROOT / 'locales/en.json').read_text(encoding='utf-8'))
for k in sorted(set(zh) ^ set(en)):
    bad(f'語系 key 只出現在一邊：{k}')
used = set()
for f in list(ROOT.glob('*.html')) + list((ROOT / 'js').glob('*.js')):
    text = f.read_text(encoding='utf-8')
    text = '\n'.join(l for l in text.splitlines() if not l.lstrip().startswith('//'))  # 註解裡的範例不算
    used |= set(re.findall(r'data-i18n="([\w.]+)"', text))
    used |= set(re.findall(r'data-i18n-attr="([^"]+)"', text) and [kv.split(':')[1].strip() for a in re.findall(r'data-i18n-attr="([^"]+)"', text) for kv in a.split(';')])
    used |= set(re.findall(r"\bt\('([\w.]+)'", text))
for k in sorted(used):
    if k not in zh and not k.endswith('.'):
        bad(f'程式用到的語系 key 不存在：{k}')

# ── 2. 練習資料 ──
TOPICS = {'forms', 'overlays', 'feedback', 'pointer', 'transitions', 'scroll', 'graphics'}
for meta_path in sorted(ROOT.glob('works/[0-9]*/meta.json')):
    d = meta_path.parent
    try:
        m = json.loads(meta_path.read_text(encoding='utf-8'))
    except Exception as e:
        bad(f'{d.name}: meta.json 讀不到（{e}）'); continue
    for field in ['title', 'short', 'summary']:
        v = m.get(field)
        if not isinstance(v, dict) or not v.get('zh-TW') or not v.get('en'):
            bad(f'{d.name}: {field} 要有中英文')
    # short 中文 8 個字以內：中文一個字算一個，英文一個詞算一個（例如「開關 Switch」＝3）
    if isinstance(m.get('short'), dict):
        sh = m['short'].get('zh-TW', '')
        size = len(re.findall(r'[\u4e00-\u9fff]', sh)) + len(re.findall(r'[A-Za-z0-9]+', sh))
        if size > 8: bad(f'{d.name}: short 超過 8 個字（{sh}）')
    if m.get('topic') not in TOPICS:
        bad(f'{d.name}: topic 不合法（{m.get("topic")}）')
    for n in m.get('notes', []):
        t = n.get('text', {})
        if not t.get('zh-TW') or not t.get('en'):
            bad(f'{d.name}: 筆記少了中文或英文（{n.get("code", "")}）')
    for thumb in ['thumb-dark.jpg', 'thumb-light.jpg']:
        if not (d / thumb).exists():
            bad(f'{d.name}: 沒有縮圖 {thumb}（python3 tools/make_thumbs.py {d.name}）')
    for f in ['index.html', 'style.css', 'script.js']:
        if not (d / f).exists():
            bad(f'{d.name}: 少了 {f}')

# ── 3. 設計規範（網站本身的 CSS，不含練習） ──
for css in sorted((ROOT / 'css').glob('*.css')):
    text = css.read_text(encoding='utf-8')
    if css.name != 'tokens.css':
        for line_no, line in enumerate(text.splitlines(), 1):
            code = re.sub(r'/\*.*?\*/', '', line)
            if 'mask-image' in code: continue  # 遮罩裡的 #000 只代表「看得到」，不是顏色
            if re.search(r'#[0-9a-fA-F]{3,8}\b', code) or re.search(r'rgba?\(', code):
                bad(f'css/{css.name}:{line_no} 寫死顏色（請用 tokens.css 的變數）')
    for line_no, line in enumerate(text.splitlines(), 1):
        code = re.sub(r'/\*.*?\*/', '', line)
        m = re.search(r'border-radius:\s*([^;}]+)', code)
        if m and m.group(1).strip() not in ('0', '0px', 'var(--radius)'):
            bad(f'css/{css.name}:{line_no} 有圓角（全站直角）')
        if '--fs-title' in code:
            bad(f'css/{css.name}:{line_no} 用了已移除的 --fs-title（改用 --fs-h1／--fs-h2）')

# ── 3b. 不用條紋背景（網站和所有練習）：假圖片一律用純色底（使用者 2026-11-30 指定） ──
for css in sorted(list((ROOT / 'css').glob('*.css')) + list((ROOT / 'works').glob('*/style.css'))):
    for line_no, line in enumerate(css.read_text(encoding='utf-8').splitlines(), 1):
        if re.search(r'repeating-(linear|radial|conic)-gradient', re.sub(r'/\*.*?\*/', '', line)):
            bad(f'{css.relative_to(ROOT)}:{line_no} 用了條紋背景（改成純色底）')

# ── 3c. 中文文字不能混到日文（假名、日文中點「・」；分隔請用「·」） ──
JP = re.compile(r'[\u3040-\u30ff]')
zh_texts = [('locales/zh-TW.json', (ROOT / 'locales' / 'zh-TW.json').read_text(encoding='utf-8'))]
for p in (ROOT / 'works').glob('*/meta.json'):
    try: zh_texts.append((str(p.relative_to(ROOT)), json.dumps(json.loads(p.read_text(encoding='utf-8')), ensure_ascii=False)))
    except ValueError: continue  # 格式寫錯的，第 2 項已經列出來了
for name, text in zh_texts:
    m = JP.search(text)
    if m: bad(f'{name} 有日文字元「{m.group()}」（中文的分隔請用「·」）')

# ── 3d. 元件包：元件的 CSS 只能用 kit/tokens.css 的變數，直角 ──
for css in sorted((ROOT / 'kit').glob('*/style.css')):
    for line_no, line in enumerate(css.read_text(encoding='utf-8').splitlines(), 1):
        code = re.sub(r'/\*.*?\*/', '', line)
        if re.search(r'#[0-9a-fA-F]{3,8}\b', code) or re.search(r'rgba?\(', code):
            bad(f'{css.relative_to(ROOT)}:{line_no} 寫死顏色（請用 kit/tokens.css 的變數）')
        m = re.search(r'border-radius:\s*([^;}]+)', code)
        if m and m.group(1).strip() not in ('0', '0px'):
            bad(f'{css.relative_to(ROOT)}:{line_no} 有圓角（全站直角）')

# ── 3e. 共用 token 一致（DESIGN.md「狀態色怎麼用」）──
#   網站 css/tokens.css 是標準；元件包 kit/tokens.css、每個練習 style.css 最上面的同名變數，深色、亮色數值都要一樣
SHARED = ['--bg', '--surface', '--surface-2', '--line', '--line-strong', '--text', '--muted',
          '--accent', '--accent-hover', '--accent-fg', '--success', '--warning', '--danger']
def token_blocks(text):
    """回傳 (深色, 亮色) 兩組 {變數: 值}：深色＝第一個 :root{…}，亮色＝[data-theme="light"] 的那一塊"""
    text = re.sub(r'/\*.*?\*/', '', text, flags=re.S)
    def grab(pattern):
        m = re.search(pattern + r'\s*\{([^}]*)\}', text)
        return {k: v.strip().upper() for k, v in re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', m.group(1))} if m else {}
    return grab(r'(?<![\w\]])\:root(?!\[)'), grab(r'\[data-theme="light"\]')
site_dark, site_light = token_blocks((ROOT / 'css/tokens.css').read_text(encoding='utf-8'))
others = [ROOT / 'kit/tokens.css'] + sorted((ROOT / 'works').glob('[0-9]*/style.css'))
for f in others:
    if not f.exists(): continue
    dark, light = token_blocks(f.read_text(encoding='utf-8'))
    for name in SHARED:
        for mode, mine, site in (('深色', dark, site_dark), ('亮色', light, site_light)):
            if name in mine and name in site and mine[name] != site[name]:
                bad(f'{f.relative_to(ROOT)}：{mode} {name} 是 {mine[name]}，網站是 {site[name]}（css/tokens.css）')
# 成功的「結果」用 --success，不用強調色（藍色代表可點、選中、進度）
for css in sorted(list((ROOT / 'css').glob('*.css')) + list((ROOT / 'kit').glob('*/style.css')) + list((ROOT / 'works').glob('*/style.css'))):
    for line_no, line in enumerate(css.read_text(encoding='utf-8').splitlines(), 1):
        code = re.sub(r'/\*.*?\*/', '', line)
        if re.search(r'(success|is-ok)\b[^{]*\{[^}]*color:\s*var\(--accent', code):
            bad(f'{css.relative_to(ROOT)}:{line_no} 成功狀態用了強調色（改用 --success）')

# ── 4. 連結 ──
for f in list(ROOT.glob('*.html')) + list((ROOT / 'js').glob('*.js')):
    text = f.read_text(encoding='utf-8')
    for href in set(re.findall(r"""href=["'`]([\w-]+\.html)""", text)):
        if not (ROOT / href).exists():
            bad(f'{f.relative_to(ROOT)}：連到不存在的 {href}')

# ── 5. 會動的圖示（js/icons.js 從 icons/ 讀 SVG） ──
for f in (ROOT / 'js').glob('*.js'):
    for name in set(re.findall(r"icon: '([a-z0-9-]+)'", f.read_text(encoding='utf-8'))):
        if not (ROOT / 'icons' / f'{name}-light.svg').exists():
            bad(f'{f.relative_to(ROOT)}：圖示 {name} 沒有存在 icons/（從 @phosphor-icons/core 的 assets/light 下載 {name}-light.svg）')

# ── 6. 練習的分享圖與分享頁（tools/make_og.py、tools/build_works.py 產生） ──
sys.path.insert(0, str(ROOT / 'tools'))
import build_works
shown = set()
for meta_path in sorted(ROOT.glob('works/[0-9]*/meta.json')):
    try: m = json.loads(meta_path.read_text(encoding='utf-8'))
    except Exception: continue
    if m.get('hidden'): continue
    d = meta_path.parent
    shown.add(d.name)
    w = {'id': d.name, **m}
    for img in ['og.jpg', 'og-en.jpg']:
        if not (d / img).exists():
            bad(f'{d.name}: 沒有分享圖 {img}（python3 tools/make_og.py {d.name}）')
    for lang, page in (('zh', d.name + '/index.html'), ('en', d.name + '/en/index.html')):
        f = ROOT / 'share' / page
        if not f.exists() or f.read_text(encoding='utf-8') != build_works.share_page(w, lang):
            bad(f'share/{page} 不存在或不是最新（python3 tools/build_works.py）')
for f in (ROOT / 'share').glob('[0-9]*') if (ROOT / 'share').exists() else []:
    if f.name not in shown:
        bad(f'share/{f.name}/ 是隱藏或不存在的練習，不該有分享頁（python3 tools/build_works.py）')

if problems:
    print(f'有 {len(problems)} 個問題：')
    for p in problems: print('  · ' + p)
    sys.exit(1)
print('靜態檢查全部通過：語系、練習資料、設計規範、連結、圖示、分享頁')
