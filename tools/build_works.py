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
"""
import json, os, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'js', 'works-data.js')
# 只有作品頁用的欄位：不放進列表資料（作品頁讀 works/<id>/meta.json；縮圖工具也直接讀 meta.json）
DETAIL = {'notes', 'useCases', 'cost', 'costNote', 'thumbAt', 'thumbEnd'}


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
    return len(works)


if __name__ == '__main__':
    print(f'works-data.js：{build()} 個練習')
