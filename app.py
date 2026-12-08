# language: Python, file: app.py, target: Flask localhost + LAN (Termux / Windows)
import os, re, time, uuid, threading, subprocess, urllib.parse
from pathlib import Path
import requests
from bs4 import BeautifulSoup
from flask import Flask, request, jsonify, render_template, send_file, Response
from flask_cors import CORS
import yt_dlp

BASE = Path(__file__).resolve().parent
DL   = BASE / "downloads"
TMP  = BASE / "temp"
DL.mkdir(exist_ok=True); TMP.mkdir(exist_ok=True)

app = Flask(__name__)
CORS(app)
app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024 * 1024  # 1 GB

# in-memory task store
TASKS = {}
LOCK  = threading.Lock()

QUALITY = {"144p":144,"240p":240,"360p":360,"480p":480,"720p":720,
           "1080p":1080,"1440p":1440,"2160p":2160,"4320p":4320}

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
      "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36")

# ---------------- helpers ----------------
def set_task(tid, **kw):
    with LOCK:
        TASKS.setdefault(tid, {}).update(kw)

def get_task(tid):
    with LOCK:
        return dict(TASKS.get(tid, {}))

def safe_name(name, ext=""):
    base = re.sub(r'[\\/:*?"<>|\r\n\t]+', ' ', name or '').strip()
    base = re.sub(r'\s+', ' ', base)[:90] or 'baemlabs-media'
    if ext:
        return base.rstrip('.') + '.' + ext.lstrip('.')
    return base

def v_format(q):
    h = QUALITY.get(q)
    if not h:
        return "bv*+ba/b"
    # prioritas mp4, fallback apapun
    return (f"bestvideo[height<={h}][ext=mp4]+bestaudio[ext=m4a]/"
            f"bestvideo[height<={h}]+bestaudio/best[height<={h}]/best")

def pick_file(tid, exts=None):
    files = sorted(DL.glob(f"{tid}_*"), key=lambda f: f.stat().st_mtime, reverse=True)
    if exts:
        filtered = [f for f in files if f.suffix.lower() in exts]
        if filtered:
            return filtered[0]
    return files[0] if files else None

# ---------------- downloaders ----------------
def dl_video(tid, url, quality):
    set_task(tid, status="starting", percent=0)
    tmpl = str(DL / f"{tid}_%(title).100B.%(ext)s")

    def hook(d):
        if d.get("status") == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            got   = d.get("downloaded_bytes") or 0
            pct   = round(got / total * 100, 1) if total else 0
            set_task(tid, status="downloading", percent=pct,
                     speed=d.get("speed"), eta=d.get("eta"))
        elif d.get("status") == "finished":
            set_task(tid, status="processing", percent=99)

    opts = {
        "outtmpl": tmpl,
        "format": v_format(quality),
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "nocheckcertificate": True,
        "merge_output_format": "mp4",
        "progress_hooks": [hook],
        "retries": 5,
        "fragment_retries": 5,
        "concurrent_fragment_downloads": 4,
        "http_headers": {"User-Agent": UA},
    }
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=True)
        f = pick_file(tid, {".mp4", ".mkv", ".webm", ".mov", ".m4a", ".mp3"})
        if not f:
            raise RuntimeError("file hasil unduhan tidak ditemukan")
        set_task(tid, status="done", percent=100, path=str(f),
                 download_name=safe_name(info.get("title") or f.stem, f.suffix),
                 size=f.stat().st_size,
                 thumbnail=info.get("thumbnail") or "")
    except Exception as e:
        set_task(tid, status="error", error=str(e))

def dl_audio(tid, url, bitrate):
    set_task(tid, status="starting", percent=0)
    tmpl = str(DL / f"{tid}_%(title).100B.%(ext)s")

    def hook(d):
        if d.get("status") == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            got   = d.get("downloaded_bytes") or 0
            pct   = round(got / total * 100, 1) if total else 0
            set_task(tid, status="downloading", percent=pct,
                     speed=d.get("speed"), eta=d.get("eta"))
        elif d.get("status") == "finished":
            set_task(tid, status="processing", percent=99)

    opts = {
        "outtmpl": tmpl,
        "format": "bestaudio/best",
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "nocheckcertificate": True,
        "progress_hooks": [hook],
        "retries": 5,
        "http_headers": {"User-Agent": UA},
        "postprocessors": [
            {"key": "FFmpegExtractAudio", "preferredcodec": "mp3",
             "preferredquality": str(bitrate)}
        ],
    }
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=True)
        f = pick_file(tid, {".mp3"}) or pick_file(tid)
        if not f:
            raise RuntimeError("file audio tidak ditemukan")
        set_task(tid, status="done", percent=100, path=str(f),
                 download_name=safe_name(info.get("title") or f.stem, "mp3"),
                 size=f.stat().st_size)
    except Exception as e:
        set_task(tid, status="error", error=str(e))

def direct_fetch(tid, url):
    set_task(tid, status="starting", percent=0)
    suffix = Path(urllib.parse.urlparse(url).path).suffix or ".mp4"
    dest = DL / f"{tid}_direct{suffix}"
    try:
        with requests.get(url, headers={"User-Agent": UA, "Referer": url},
                          stream=True, timeout=90, allow_redirects=True) as r:
            r.raise_for_status()
            total = int(r.headers.get("Content-Length") or 0)
            got = 0
            with open(dest, "wb") as fh:
                for chunk in r.iter_content(chunk_size=1024 * 512):
                    if not chunk:
                        continue
                    fh.write(chunk)
                    got += len(chunk)
                    pct = round(got / total * 100, 1) if total else 0
                    set_task(tid, status="downloading", percent=pct)
        name = Path(urllib.parse.urlparse(url).path).name or "baemlabs-media"
        set_task(tid, status="done", percent=100, path=str(dest),
                 download_name=safe_name(Path(name).stem, dest.suffix),
                 size=dest.stat().st_size)
    except Exception as e:
        set_task(tid, status="error", error=str(e))

# ---------------- compressor ----------------
def ffprobe_duration(path):
    try:
        out = subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
            text=True)
        return float(out.strip())
    except Exception:
        return 0.0

def compress(tid, input_path, quality):
    set_task(tid, status="starting", percent=0)
    dur = ffprobe_duration(input_path)
    crf  = {"high": 20, "balanced": 26, "small": 31}.get(quality, 26)
    out  = DL / f"{tid}_compressed.mp4"

    # -preset slow = kompresi maksimal tanpa merusak detail
    # resolusi & fps TIDAK diubah, hanya bitrate/ukuran yang turun
    cmd = [
        "ffmpeg", "-y", "-i", str(input_path),
        "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
        "-profile:v", "high", "-level", "4.2",
        "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",  # pastikan genap, resolusi tetap
        "-c:a", "aac", "-b:a", "160k",
        "-movflags", "+faststart",
        "-progress", "pipe:1", "-nostats",
        str(out)
    ]
    try:
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE,
                                stderr=subprocess.DEVNULL, text=True, bufsize=1)
        for line in proc.stdout:
            line = line.strip()
            if line.startswith("out_time_us=") or line.startswith("out_time_ms="):
                try:
                    us = int(line.split("=", 1)[1])
                    pct = min(round(us / 1_000_000 / dur * 100, 1), 99) if dur else 0
                    set_task(tid, status="compressing", percent=max(pct, 0))
                except ValueError:
                    pass
        proc.wait()
        if proc.returncode != 0 or not out.exists():
            raise RuntimeError("ffmpeg gagal saat kompresi")
        set_task(tid, status="done", percent=100, path=str(out),
                 download_name=safe_name("baemlabs-compressed", "mp4"),
                 size=out.stat().st_size)
    except Exception as e:
        set_task(tid, status="error", error=str(e))
    finally:
        try:
            input_path.unlink()
        except Exception:
            pass

# ---------------- scanner ----------------
def scan_page(url):
    res = {"title": "", "thumbnail": "", "ytdlp": [], "direct": [], "note": ""}

    # 1) yt-dlp (covers YT/TT/IG/FB/X, juga banyak situs lain)
    try:
        with yt_dlp.YoutubeDL({
            "quiet": True, "no_warnings": True, "noplaylist": True,
            "skip_download": True, "nocheckcertificate": True,
            "http_headers": {"User-Agent": UA},
        }) as ydl:
            info = ydl.extract_info(url, download=False)
            res["title"] = info.get("title") or ""
            res["thumbnail"] = info.get("thumbnail") or ""
            seen = set()
            for f in info.get("formats") or []:
                h = f.get("height")
                if not h or f.get("vcodec") in (None, "none"):
                    continue
                key = (h, f.get("ext"))
                if key in seen:
                    continue
                seen.add(key)
                res["ytdlp"].append({
                    "height": h, "label": f"{h}p", "ext": f.get("ext") or "",
                    "filesize": f.get("filesize") or f.get("filesize_approx") or 0
                })
    except Exception:
        pass

    # 2) scrape HTML langsung
    try:
        r = requests.get(url, headers={"User-Agent": UA,
                                       "Accept-Language": "id-ID,id;q=0.9,en;q=0.8"},
                         timeout=30, allow_redirects=True)
        r.raise_for_status()
        soup = BeautifulSoup(r.text, "html.parser")

        # og:video meta
        for meta in soup.find_all("meta"):
            prop = (meta.get("property") or meta.get("name") or "").lower()
            if prop in ("og:video", "og:video:url", "og:video:secure_url"):
                src = meta.get("content")
                if src:
                    res["direct"].append({"url": urllib.parse.urljoin(url, src),
                                          "label": "og:video"})
            if prop == "og:title" and not res["title"]:
                res["title"] = meta.get("content") or ""

        found = set()
        for tag in soup.find_all(["video", "source"]):
            src = tag.get("src") or tag.get("data-src")
            if src:
                found.add(urllib.parse.urljoin(url, src))
        for m in re.finditer(
                r'https?://[^\s"\'<>]+?\.(?:mp4|webm|mkv|mov|m3u8|mpd)(?:\?[^\s"\'<>]*)?',
                r.text, re.I):
            found.add(m.group(0))

        for src in found:
            if len(src) > 2000:
                continue
            res["direct"].append({
                "url": src,
                "label": Path(urllib.parse.urlparse(src).path).name or src[:70]
            })
    except Exception as e:
        if not res["note"]:
            res["note"] = str(e)

    # dedupe
    seen_urls = set()
    uniq = []
    for d in res["direct"]:
        if d["url"] in seen_urls:
            continue
        seen_urls.add(d["url"])
        uniq.append(d)
    res["direct"] = uniq[:40]
    res["ytdlp"].sort(key=lambda x: x["height"], reverse=True)

    if not res["ytdlp"] and not res["direct"]:
        res["note"] = (res["note"] or
            "Tidak ada media terdeteksi. Halaman ini kemungkinan memuat video "
            "lewat JavaScript atau butuh login.")
    return res

# ---------------- routes ----------------
@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/health")
def api_health():
    return jsonify({"ok": True, "service": "baemlabs", "version": "2.0"})

@app.route("/api/qualities")
def api_qualities():
    return jsonify({"video": list(QUALITY.keys()), "audio": [320, 192, 128],
                    "compress": ["high", "balanced", "small"]})

@app.route("/api/download", methods=["POST"])
def api_download():
    body = request.get_json(silent=True) or {}
    url = (body.get("url") or "").strip()
    if not url:
        return jsonify({"error": "URL kosong"}), 400
    tid = uuid.uuid4().hex
    threading.Thread(target=dl_video,
                     args=(tid, url, body.get("quality", "1080p")),
                     daemon=True).start()
    return jsonify({"task_id": tid})

@app.route("/api/audio", methods=["POST"])
def api_audio():
    body = request.get_json(silent=True) or {}
    url = (body.get("url") or "").strip()
    if not url:
        return jsonify({"error": "URL kosong"}), 400
    tid = uuid.uuid4().hex
    threading.Thread(target=dl_audio,
                     args=(tid, url, body.get("bitrate", "192")),
                     daemon=True).start()
    return jsonify({"task_id": tid})

@app.route("/api/direct", methods=["POST"])
def api_direct():
    body = request.get_json(silent=True) or {}
    url = (body.get("url") or "").strip()
    if not url:
        return jsonify({"error": "URL kosong"}), 400
    tid = uuid.uuid4().hex
    if ".m3u8" in url.lower() or ".mpd" in url.lower():
        threading.Thread(target=dl_video, args=(tid, url, "1080p"), daemon=True).start()
    else:
        threading.Thread(target=direct_fetch, args=(tid, url), daemon=True).start()
    return jsonify({"task_id": tid})

@app.route("/api/scan", methods=["POST"])
def api_scan():
    body = request.get_json(silent=True) or {}
    url = (body.get("url") or "").strip()
    if not url:
        return jsonify({"error": "URL kosong"}), 400
    return jsonify(scan_page(url))

@app.route("/api/compress", methods=["POST"])
def api_compress():
    f = request.files.get("file")
    if not f:
        return jsonify({"error": "File kosong"}), 400
    tid = uuid.uuid4().hex
    suffix = Path(f.filename or "input.mp4").suffix or ".mp4"
    tmp = TMP / f"{tid}_input{suffix}"
    f.save(str(tmp))
    threading.Thread(target=compress,
                     args=(tid, tmp, request.form.get("quality", "balanced")),
                     daemon=True).start()
    return jsonify({"task_id": tid})

@app.route("/api/progress/<tid>")
def api_progress(tid):
    t = get_task(tid)
    if not t:
        return jsonify({"status": "not_found", "percent": 0})
    t.pop("path", None)
    return jsonify(t)

@app.route("/api/file/<tid>")
def api_file(tid):
    t = get_task(tid)
    if t.get("status") != "done" or not t.get("path"):
        return jsonify({"error": "File belum siap"}), 404
    p = Path(t["path"])
    if not p.exists():
        return jsonify({"error": "File hilang"}), 404
    return send_file(str(p), as_attachment=True,
                     download_name=t.get("download_name") or p.name)

# proxy untuk TikTok / WhatsApp / tab lain
BLOCK_HEADERS = {
    "x-frame-options", "content-security-policy",
    "content-security-policy-report-only", "strict-transport-security",
    "cross-origin-embedder-policy", "cross-origin-opener-policy",
    "cross-origin-resource-policy", "content-encoding",
    "content-length", "transfer-encoding", "connection",
}

@app.route("/api/proxy")
def api_proxy():
    target = request.args.get("url")
    if not target:
        return "Missing url", 400
    try:
        r = requests.get(target,
                         headers={"User-Agent": UA,
                                  "Accept-Language": "id-ID,id;q=0.9,en;q=0.8"},
                         timeout=40, allow_redirects=True)
    except Exception as e:
        return f"Proxy gagal: {e}", 502

    ctype = r.headers.get("Content-Type", "application/octet-stream")

    if "text/html" in ctype:
        soup = BeautifulSoup(r.text, "html.parser")
        # rewrite semua a/href/src relatif
        for a in soup.find_all("a", href=True):
            a["href"] = "/api/proxy?url=" + urllib.parse.quote(
                urllib.parse.urljoin(target, a["href"]))
        for tag, attr in [("script", "src"), ("link", "href"),
                          ("img", "src"), ("iframe", "src"),
                          ("source", "src"), ("video", "src")]:
            for el in soup.find_all(tag):
                v = el.get(attr)
                if v:
                    el[attr] = urllib.parse.urljoin(target, v)
        guard = ("<script>try{Object.defineProperty(window,'top',"
                 "{get:function(){return window.self;}});}catch(e){}</script>")
        html = str(soup).replace("</head>", guard + "</head>")
        resp = Response(html, status=r.status_code,
                        content_type="text/html; charset=utf-8")
    else:
        resp = Response(r.content, status=r.status_code, content_type=ctype)

    for k, v in r.headers.items():
        if k.lower() in BLOCK_HEADERS:
            continue
        resp.headers[k] = v
    return resp

# ---------------- housekeeping ----------------
def sweeper():
    while True:
        time.sleep(1800)
        cutoff = time.time() - 6 * 3600
        for folder in (DL, TMP):
            for p in folder.glob("*"):
                try:
                    if p.stat().st_mtime < cutoff:
                        p.unlink()
                except Exception:
                    pass

threading.Thread(target=sweeper, daemon=True).start()

if __name__ == "__main__":
    print("\n" + "=" * 52)
    print("  BAEMLABS - PREMIUM MEDIA SUITE")
    print("  http://localhost:5000")
    print("=" * 52 + "\n")
    app.run(host="0.0.0.0", port=5000, threaded=True, debug=False)
