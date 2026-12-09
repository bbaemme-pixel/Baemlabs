import os, yt_dlp
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route("/info")
def info():
    url = request.args.get("url")
    if not url: return jsonify({"error": "missing"}), 400

    # Opsi sakti: paksa gabungin video & audio, bypass limit TikTok
    opts = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "format": "bestvideo+bestaudio/best", # Ambil kualitas tertinggi + audio
        "nocheckcertificate": True,
        "extractor_args": {"tiktok": {"app_version": "20.9.0"}} # Trik biar tiktok gak block
    }

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            data = ydl.extract_info(url, download=False)
            
        formats = []
        # Ambil format yang udah digabung (ada video & audio sekaligus)
        for f in data.get("formats", []):
            if f.get("vcodec") != "none" and f.get("acodec") != "none":
                formats.append({
                    "label": f.get("format_note") or f.get("height") and f"{f['height']}p",
                    "quality": f.get("height") and f"{f['height']}p" or "audio",
                    "format": "video/mp4",
                    "url": f.get("url")
                })
        
        # Kalau gak ada yang digabung, ambil format terbaik aja
        if not formats:
            for f in data.get("formats", []):
                if f.get("vcodec") != "none":
                     formats.append({
                        "label": f.get("format_note") or f.get("height") and f"{f['height']}p",
                        "quality": f.get("height") and f"{f['height']}p" or "audio",
                        "format": "video/mp4",
                        "url": f.get("url")
                    })
                    
        return jsonify({"title": data.get("title", "Video"), "options": formats})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 8080)))
