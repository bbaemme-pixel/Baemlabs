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
        # Ambil format yang punya video (bukan audio doang)
        for f in data.get("formats", []):
            if f.get("vcodec") != "none":
                formats.append({
                    "label": f.get("format_note") or (f.get("height") and f"{f['height']}p") or "Video",
                    "quality": (f.get("height") and f"{f['height']}p") or "video",
                    "format": "video/mp4",
                    "url": f.get("url")
                })
                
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
    # Rute ini sekarang khusus buat download video berdasarkan URL VIDEO mentah
    video_url = request.args.get("url")
    if not video_url: return jsonify({"error": "missing url"}), 400

    temp_dir = tempfile.mkdtemp()
    opts = {
        "quiet": True,
        "no_warnings": True,
        "nocheckcertificate": True,
        "http_headers": {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
    }

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            # Download file dari URL mentah
            filename = ydl.urlopen(video_url).headers.get('Content-Disposition', 'video.mp4')
            # ... proses download file ke temp ... (ini tricky kalau pake yt-dlp buat URL mentah)
            # Kita pake requests aja buat URL mentah
            import requests
            r = requests.get(video_url, stream=True)
            r.raise_for_status()
            filepath = os.path.join(temp_dir, "video.mp4")
            with open(filepath, 'wb') as f:
                for chunk in r.iter_content(chunk_size=8192):
                    f.write(chunk)

        if os.path.exists(filepath):
            return send_file(filepath, mimetype="video/mp4", as_attachment=True, download_name="video.mp4")
        else:
            return jsonify({"error": "File gagal dibuat"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 8080)))
