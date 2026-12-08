import os, yt_dlp
from flask import Flask, request, jsonify
from flask_cors import CORS
app = Flask(__name__)
CORS(app)

@app.route("/info")
def info():
    url = request.args.get("url")
    if not url: return jsonify({"error": "missing"}), 400
    opts = {"quiet": True, "no_warnings": True, "skip_download": True}
    with yt_dlp.YoutubeDL(opts) as ydl:
        data = ydl.extract_info(url, download=False)
    formats = []
    for f in data.get("formats", []):
        if f.get("vcodec") == "none" and f.get("acodec") != "none":
            fmt = "audio"
        elif f.get("vcodec") != "none":
            fmt = "video/mp4"
        else:
            continue
        formats.append({
            "label": f.get("format_note") or (f.get("height") and f"{f['height']}p"),
            "quality": (f.get("height") and f"{f['height']}p") or "audio",
            "format": fmt,
            "url": f.get("url")
        })
    return jsonify({"title": data.get("title", "untitled"), "options": formats})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 8080)))
