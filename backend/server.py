import os, yt_dlp, tempfile
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Konfigurasi dasar yt-dlp
YDL_OPTS = {
    "quiet": True,
    "no_warnings": True,
    "nocheckcertificate": True,
    "extractor_args": {"tiktok": {"app_version": "20.9.0"}},
    "http_headers": {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
}

@app.route("/info")
def info():
    url = request.args.get("url")
    if not url: return jsonify({"error": "missing"}), 400

    opts = YDL_OPTS.copy()
    opts["skip_download"] = True

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            data = ydl.extract_info(url, download=False)
            
        formats = []
        # Ambil format yang punya audio & video sekaligus
        for f in data.get("formats", []):
            if f.get("vcodec") != "none" and f.get("acodec") != "none":
                formats.append({
                    "label": f.get("format_note") or (f.get("height") and f"{f['height']}p") or "Video",
                    "quality": (f.get("height") and f"{f['height']}p") or "video",
                    "format": "video/mp4",
                    "url": f.get("url")
                })
                
        # Kalau gak ada format gabungan, kasih link ke endpoint download backend
        if not formats:
             formats.append({
                "label": "Video (Server)",
                "quality": "1080p",
                "format": "video/mp4",
                "url": f"https://baemlabs-production.up.railway.app/download?url={url}"
             })

        return jsonify({"title": data.get("title", "Video"), "options": formats})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/download")
def download():
    url = request.args.get("url")
    if not url: return jsonify({"error": "missing url"}), 400

    temp_dir = tempfile.mkdtemp()
    opts = YDL_OPTS.copy()
    opts.update({
        "format": "bestvideo+bestaudio/best",
        "merge_output_format": "mp4",
        "outtmpl": os.path.join(temp_dir, "video.%(ext)s")
    })

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=True)
            filepath = ydl.prepare_filename(info)
            if not filepath.endswith('.mp4'):
                filepath = filepath.rsplit('.', 1)[0] + '.mp4'

        if os.path.exists(filepath):
            return send_file(filepath, mimetype="video/mp4", as_attachment=True, download_name="video.mp4")
        else:
            return jsonify({"error": "File gagal dibuat"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 8080)))
