"""截圖工具共用：確定本機伺服器開著，交出它的網址。

· 5173 已經開著（使用者開的，或 preview_start 開的）就直接用，結束時不會關它
· 沒開就在空的連接埠自己啟動一個，用完關掉（做法和 check_pages.mjs 一樣）
為什麼需要：伺服器沒開時 Chrome 還是會「成功」截圖，只是截到「無法連上這個網站」的錯誤頁，縮圖就被蓋掉了。

  with local_server.running() as base:   # base 例如 http://localhost:5173
"""
import contextlib, os, socket, subprocess, sys, time, urllib.request

TOOLS = os.path.dirname(os.path.abspath(__file__))
DEFAULT = 'http://localhost:5173'


def is_up(base):
    # 順便確認真的是 Motion Lab（別的專案也可能用 5173）
    try:
        with urllib.request.urlopen(f'{base}/js/works-data.js', timeout=5) as r:
            return b'export const WORKS' in r.read(2000)
    except OSError:
        return False


@contextlib.contextmanager
def running():
    if is_up(DEFAULT):
        yield DEFAULT
        return
    with socket.socket() as s:
        s.bind(('', 0))
        port = s.getsockname()[1]
    base = f'http://localhost:{port}'
    p = subprocess.Popen([sys.executable, os.path.join(TOOLS, 'serve.py'), str(port)],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            if is_up(base):
                break
            time.sleep(.15)
        else:
            sys.exit('本機伺服器啟動不了（python3 tools/serve.py）')
        yield base
    finally:
        p.terminate()
        p.wait()
