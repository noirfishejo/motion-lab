"""產生分享預覽圖（貼網址到 LINE、Facebook、Slack 時顯示的圖片）：
  og.png / og-en.png                  全站（中文／英文），首頁、作品頁和 en/index.html 用，練習數量自動帶入
  works/<練習>/og.jpg / og-en.jpg      單一練習（中文／英文），分享 share/<練習>/ 網址時顯示（見 build_works.py）

用法（該練習要先有縮圖 thumb-dark.jpg；伺服器沒開會自己啟動；通常直接跑 tools/finish.py，它會呼叫這支）：
  python3 tools/make_og.py                 # 全站＋所有練習
  python3 tools/make_og.py 65-new-thing    # 全站＋指定的練習（新增練習後用這個）
隱藏的練習（meta.json 有 "hidden": true）不算進練習數，也不產生分享圖。
"""
import json, glob, os, subprocess, sys, tempfile
import local_server
import build_works  # 分享頁要指向剛產生的分享圖，最後重建一次

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
QUALITY = 82  # 練習分享圖有縮圖照片，存 JPEG 檔案小很多


def shoot(url, out):
    subprocess.run([
        CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1200,630',
        '--virtual-time-budget=3000', f'--screenshot={out}', url
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)


def visible_works():
    ids = []
    for p in sorted(glob.glob(os.path.join(ROOT, 'works', '[0-9]*', 'meta.json'))):
        if not json.load(open(p, encoding='utf-8')).get('hidden'):
            ids.append(os.path.basename(os.path.dirname(p)))
    return ids


if __name__ == '__main__':
    if not os.path.exists(CHROME):
        sys.exit('找不到 Google Chrome，請先安裝：https://www.google.com/chrome/')
    visible = visible_works()
    with local_server.running() as base:
        n = len(visible)
        for lang, name in (('zh', 'og.png'), ('en', 'og-en.png')):
            shoot(f'{base}/tools/og.html?lang={lang}&n={n}', os.path.join(ROOT, name))
            print(f'{name}（{n} 個練習）')

        ids = sys.argv[1:] or visible
        with tempfile.TemporaryDirectory() as tmp:
            for i, work_id in enumerate(ids, 1):
                if work_id not in visible:
                    print(f'略過 {work_id}：找不到或已隱藏'); continue
                for lang, name in (('zh', 'og.jpg'), ('en', 'og-en.jpg')):
                    png = os.path.join(tmp, f'{work_id}-{lang}.png')
                    shoot(f'{base}/tools/og-work.html?id={work_id}&lang={lang}', png)
                    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', str(QUALITY), png,
                                    '--out', os.path.join(ROOT, 'works', work_id, name)],
                                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                print(f'[{i}/{len(ids)}] {work_id}', flush=True)
    build_works.build()
    print('分享頁 share/<練習>/ 已更新')
