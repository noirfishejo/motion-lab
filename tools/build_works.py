"""把每個練習資料夾裡的 meta.json 合成一個 js/works-data.js（列表用的資料，每一頁都會讀）。

為什麼要這樣做：
· 新增或修改練習時，只要動那個練習自己的資料夾（index.html／style.css／script.js／meta.json）
· 網站只需要讀一個檔案，不用一次發幾十個請求，首頁比較快
· 只放列表用得到的欄位（名稱、摘要、分類、標籤…）：重點筆記、適用情境這些只有作品頁用，
  作品頁打開時才讀那個練習自己的 meta.json，練習再多，每一頁要載入的資料也不會跟著暴增
· GitHub Pages 是靜態網站，所以合好的 works-data.js 也要一起存進版本紀錄

什麼時候會執行：
· tools/serve.py 啟動時、以及網頁要讀 works-data.js 時（有 meta.json 比它新就自動重新產生）
· 也可以手動執行：python3 tools/build_works.py
同時產生每個練習的分享頁 share/<練習>/index.html（中文）、share/<練習>/en/index.html（英文），見 build_share()
"""
import json, os, glob, shutil
from html import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'js', 'works-data.js')
# 只有作品頁用的欄位：不放進列表資料（作品頁讀 works/<id>/meta.json；縮圖工具也直接讀 meta.json）
DETAIL = {'notes', 'useCases', 'cost', 'costNote', 'thumbAt', 'thumbEnd'}
SITE = 'https://noirfishejo.github.io/motion-lab/'
SHARE = os.path.join(ROOT, 'share')


def meta_files():
    # 資料夾名稱開頭是數字的才是練習（_template 不算），依名稱排序 = 首頁的順序
    return sorted(p for p in glob.glob(os.path.join(ROOT, 'works', '*', 'meta.json'))
                  if os.path.basename(os.path.dirname(p))[:1].isdigit())


def needs_build():
    if not os.path.exists(OUT):
        return True
    built = os.path.getmtime(OUT)
    files = meta_files()
    # 刪除或改名練習時 meta.json 不會變新，所以也比對 works 資料夾本身的修改時間
    return os.path.getmtime(os.path.join(ROOT, 'works')) > built or any(os.path.getmtime(p) > built for p in files)


def build():
    works = []
    for path in meta_files():
        with open(path, encoding='utf-8') as f:
            data = json.load(f)
        if data.get('hidden'):
            continue  # 管理頁（manage.html）設成隱藏的練習：不放進列表，網站上看不到
        works.append({'id': os.path.basename(os.path.dirname(path)),
                      **{k: v for k, v in data.items() if k not in DETAIL}})
    # 一個練習一行：檔案比較小，改一個練習時版本紀錄也只差一行
    body = '[\n' + ',\n'.join(json.dumps(w, ensure_ascii=False, separators=(',', ':')) for w in works) + '\n]'
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// ⚠ 自動產生的檔案，請不要直接修改。\n'
                '// 只有列表用的欄位；重點筆記等細節作品頁才讀 works/<練習>/meta.json。\n'
                '// 要改練習的名稱、說明、筆記：改 works/<練習>/meta.json，'
                'tools/build_works.py 會重新產生這個檔案（serve.py 會自動執行）。\n'
                f'export const WORKS = {body};\n')
    build_share(works)
    return len(works)


# ── 每個練習的分享頁 share/<練習>/（中文）和 share/<練習>/en/（英文） ──
# LINE、Facebook 這類網站抓分享資訊時不會執行 JavaScript，work.html?id= 又是同一個靜態頁，
# 所以每個練習要有一個自己的小頁面放標題、說明和分享圖（works/<練習>/og.jpg，由 make_og.py 產生）；
# 真人打開會立刻轉到 work.html?id=（做法和 en/index.html 一樣）。作品頁的「複製分享連結」複製的就是這個網址
def share_page(w, lang):
    en = lang == 'en'
    key = 'en' if en else 'zh-TW'
    depth = '../../../' if en else '../../'
    target = f"work.html?id={w['id']}" + ('&lang=en' if en else '')
    url = f"{SITE}share/{w['id']}/" + ('en/' if en else '')
    img_name = 'og-en.jpg' if en else 'og.jpg'
    # 還沒產生練習分享圖時先用全站的
    img = (f"{SITE}works/{w['id']}/{img_name}" if os.path.exists(os.path.join(ROOT, 'works', w['id'], img_name))
           else SITE + ('og-en.png' if en else 'og.png'))
    title = escape(f"{w['title'][key]} · Motion Lab")
    desc = escape(w['summary'][key])
    return f'''<!doctype html>
<html lang="{'en' if en else 'zh-Hant'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!-- ⚠ 自動產生的檔案（tools/build_works.py），請不要直接修改；改 works/{w['id']}/meta.json -->
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Motion Lab">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{img}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="{'en_US' if en else 'zh_TW'}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="{SITE}{escape(target)}">
  <meta http-equiv="refresh" content="0; url={depth}{escape(target)}">
  <script>location.replace('{depth}{target}' + location.hash);</script>
  <style>body {{ background: #0B0D10; color: #F0F0F0; font-family: sans-serif; }}</style>
</head>
<body>
  <p><a href="{depth}{escape(target)}" style="color: #6E83FF">{escape(w['title'][key])}</a></p>
</body>
</html>
'''


def build_share(works):
    ids = {w['id'] for w in works}
    os.makedirs(SHARE, exist_ok=True)
    # 刪掉已隱藏、改名或刪除的練習留下的分享頁
    for name in os.listdir(SHARE):
        if name[:1].isdigit() and name not in ids:
            shutil.rmtree(os.path.join(SHARE, name))
    for w in works:
        for lang, sub in (('zh', ''), ('en', 'en')):
            folder = os.path.join(SHARE, w['id'], sub)
            os.makedirs(folder, exist_ok=True)
            path = os.path.join(folder, 'index.html')
            page = share_page(w, lang)
            # 內容沒變就不寫，版本紀錄才不會每次都多出幾十個修改
            if not os.path.exists(path) or open(path, encoding='utf-8').read() != page:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(page)


if __name__ == '__main__':
    print(f'works-data.js：{build()} 個練習')
