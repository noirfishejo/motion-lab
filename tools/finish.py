"""收尾指令：改完之後跑這一個，縮圖、分享圖、分享頁和兩個檢查一次做完。

  python3 tools/finish.py                  自動找出這個分支改過的練習和元件（和 main 比，加上還沒 commit 的）
  python3 tools/finish.py 95-image-stack   指定練習，圖片一定重做（自動判斷會略過圖片已經是最新的）
  python3 tools/finish.py --check          不重做圖片，只跑檢查
  python3 tools/finish.py --all            畫面檢查加上每個練習頁和元件頁（改到共用的頁首、側欄、版面時用，約 3 分鐘）

順序
  1. 縮圖    make_thumbs.py：改過的練習
  2. 分享圖  make_og.py：改過的練習＋全站（練習數），並重建分享頁 share/
  3. 檔案    check_site.py
  4. 畫面    check_pages.mjs：主要頁面＋改過的練習和元件
前一個檢查沒過，後一個還是會跑，問題一次看完。全部通過回傳 0，有問題回傳 1。
不會自動 commit：圖片要先用眼睛看過（截到的是不是最好看的那一刻，程式判斷不了）。
"""
import argparse, json, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ('index.html', 'style.css', 'script.js', 'meta.json')
IMAGES = ('thumb-dark.jpg', 'thumb-light.jpg', 'og.jpg', 'og-en.jpg')


def git(*args):
    # -z：檔名用 \0 分隔，中文檔名才不會被轉成跳脫字元
    r = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f'git {" ".join(args)} 失敗：{r.stderr.strip()}')
    return r.stdout


def changed_files():
    base = git('merge-base', 'main', 'HEAD').strip()  # 在 main 上時就是 HEAD，等於只看還沒 commit 的
    out = git('diff', '--name-only', '--no-renames', '-z', base) + git('ls-files', '--others', '--exclude-standard', '-z')
    return [Path(p) for p in out.split('\0') if p]


def meta(work_id):
    """讀不到（刪掉了或格式寫錯）回傳 None；格式錯誤由 check_site.py 說明"""
    try:
        return json.loads((ROOT / 'works' / work_id / 'meta.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None


def images_of(work_id):
    hidden = (meta(work_id) or {}).get('hidden')  # 隱藏的練習不產生分享圖
    return [ROOT / 'works' / work_id / n for n in IMAGES if not (hidden and n.startswith('og'))]


def outdated(work_id):
    d, images = ROOT / 'works' / work_id, images_of(work_id)
    if not all(p.exists() for p in images):
        return True
    return max((d / n).stat().st_mtime for n in SOURCES if (d / n).exists()) > min(p.stat().st_mtime for p in images)


def run(title, *cmd):
    print(f'\n── {title} ──', flush=True)
    return subprocess.run(cmd, cwd=ROOT).returncode == 0


def main():
    ap = argparse.ArgumentParser(description='縮圖、分享圖、檢查一次做完（說明見檔案開頭）')
    ap.add_argument('ids', nargs='*', metavar='練習', help='例如 95-image-stack；不寫就自動找改過的')
    ap.add_argument('--check', action='store_true', help='不重做圖片，只跑檢查')
    ap.add_argument('--all', action='store_true', help='畫面檢查加上每個練習頁和元件頁')
    a = ap.parse_args()
    started = time.time()

    wrong = [i for i in a.ids if not i[:1].isdigit() or not (ROOT / 'works' / i / 'meta.json').is_file()]
    if wrong:
        sys.exit(f'找不到練習：{"、".join(wrong)}（要寫 works/ 裡的資料夾名稱）')

    files = changed_files()
    touched = sorted({p.parts[1] for p in files
                      if len(p.parts) == 3 and p.parts[0] == 'works' and p.parts[1][:1].isdigit() and p.name in SOURCES})
    works = list(dict.fromkeys(a.ids)) or [w for w in touched if meta(w) is not None]
    gone = [w for w in touched if not (ROOT / 'works' / w / 'meta.json').exists()]
    kits = sorted({p.parts[1] for p in files
                   if len(p.parts) == 3 and p.parts[0] == 'kit' and (ROOT / 'kit' / p.parts[1] / 'script.js').exists()})
    print(f'練習：{"、".join(works) or "沒有改到"}')
    print(f'元件：{"、".join(kits) or "沒有改到"}')
    if gone:
        print(f'已刪除的練習：{"、".join(gone)}')

    # ── 1、2. 圖片 ──
    steps, py = [], sys.executable
    redo = [] if a.check else [w for w in works if a.ids or outdated(w)]
    if redo:
        ok = run('縮圖', py, 'tools/make_thumbs.py', *redo)
        steps.append(('縮圖', ok))
        if not ok:
            sys.exit('\n縮圖沒有做完，先停在這裡（分享圖要用到縮圖）')
    # 刪掉練習時全站分享圖上的練習數也要更新：make_og.py 會略過不存在的練習，只重做全站的
    if redo or (gone and not a.check):
        steps.append(('分享圖', run('分享圖', py, 'tools/make_og.py', *redo, *gone)))
    elif not a.check:
        print('圖片都是最新的，不用重做')

    # ── 3、4. 檢查 ──
    steps.append(('檔案檢查', run('檔案檢查', py, 'tools/check_site.py')))
    pages = [f'work.html?id={w}' for w in works if not (meta(w) or {}).get('hidden')] + [f'kit.html?c={k}' for k in kits]
    steps.append(('畫面檢查', run('畫面檢查', 'node', 'tools/check_pages.mjs', '--plus', *(['--all'] if a.all else []), *pages)))

    # ── 結果 ──
    print(f'\n── 結果（{round(time.time() - started)} 秒）──')
    for name, ok in steps:
        print(f'{"通過" if ok else "✗ 有問題"}：{name}')
    if redo:
        print('\ncommit 前打開這些圖看一下：')
        for w in redo:
            print('  ' + '  '.join(str(p.relative_to(ROOT)) for p in images_of(w)))
    return 0 if all(ok for _, ok in steps) else 1


if __name__ == '__main__':
    sys.exit(main())
