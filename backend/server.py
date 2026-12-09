import os, yt_dlp, subprocess, tempfile, uuid
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route("/info")
def info():
    url = request.args.get("url")
    if not url: return jsonify({"error": "missing"}), 400

    opts = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "format": "bestvideo+bestaudio/best", # Paksa gabung audio+video
        "nocheckcertificate": True,
        "extractor_args": {"tiktok": {"app_version": "20.9.0"}},
        "http_headers": {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
    }

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            data = ydl.extract_info(url, download=False)
            
        formats = []
        # Cari format yang udah ada audio & videonya sekaligus (format merged)
        for f in data.get("formats", []):
            if f.get("vcodec") != "none" and f.get("acodec") != "none":
                formats.append({
                    "label": f.get("format_note") or (f.get("height") and f"{f['height']}p") or "video",
                    "quality": (f.get("height") and f"{f['height']}p") or "audio",
                    "format": "video/mp4",
                    "url": f.get("url")
                })
        
        # Kalau gak ada yang udah merged, kita suruh frontend buat download via endpoint /download di backend ini
        if not formats:
            formats.append({
                "label": "Best Quality",
                "quality": "1080p",
                "format": "video/mp4",
                "url": f"https://baemlabs-production.up.railway.app/download?url={url}" # Fallback ke endpoint download
            })

        return jsonify({"title": data.get("title", "Video"), "options": formats})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/download")
def download():
    url = request.args.get("url")
    if not url: return jsonify({"error": "missing"}), 400

    temp_dir = tempfile.mkdtemp()
    out_tmpl = os.path.join(temp_dir, "%(id)s.%(ext)s")

    opts = {
        "quiet": True,
        "no_warnings": True,
        "format": "bestvideo+bestaudio/best",
        "merge_output_format": "mp4", # Wajib MP4 biar di HP bisa diputer
        "outtmpl": out_tmpl,
        "nocheckcertificate": True,
        "extractor_args": {"tiktok": {"app_version": "20.9.0"}},
        "http_headers": {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
    }

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=True)
            filepath = ydl.prepare_filename(info)
            if not filepath.endswith('.mp4'):
                filepath = filepath.rsplit('.', 1)[0] + '.mp4'

        if os.path.exists(filepath):
            return send_file(filepath, mimetype="video/mp4", as_attachment=True, download_name=f"{info.get('title', 'video')}.mp4")
        else:
            return jsonify({"error": "file gagal dibuat"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 8080)))
