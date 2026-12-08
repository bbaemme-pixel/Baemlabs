FROM node:20-slim

# Install dependensi sistem
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install yt-dlp versi terbaru
RUN curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
    && chmod a+rx /usr/local/bin/yt-dlp

# Setup direktori kerja
WORKDIR /app

# Copy semua file project
COPY . .

# Render ngasih port dinamis, kita paksa pake env PORT
ENV PORT=8787
EXPOSE 8787

# Jalanin server
CMD ["node", "server.js"]
