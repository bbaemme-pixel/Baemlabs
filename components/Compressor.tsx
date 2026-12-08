"use client";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Minimize2, Loader2, CheckCircle2, AlertCircle, FileVideo } from "lucide-react";

export default function Compressor() {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle"|"running"|"done"|"error">("idle");
  const [origSize, setOrigSize] = useState(0);
  const [newSize, setNewSize] = useState(0);
  const ffmpegRef = useRef<any>(null);

  const loadFFmpeg = async () => {
    if (ffmpegRef.current) return ffmpegRef.current;
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const { toBlobURL } = await import("@ffmpeg/util");
    const ffmpeg = new FFmpeg();
    const base = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
    await ffmpeg.load({
      coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm")
    });
    ffmpeg.on("progress", ({ progress: p }: any) => setProgress(Math.round(p * 100)));
    ffmpegRef.current = ffmpeg;
    return ffmpeg;
  };

  const run = async () => {
    if (!file) return;
    setStatus("running"); setProgress(0); setOrigSize(file.size);
    try {
      const ffmpeg = await loadFFmpeg();
      const { fetchFile } = await import("@ffmpeg/util");
      const input = "input" + (file.name.match(/\.[^.]+$/)?.[0] || ".mp4");
      const output = "output.mp4";
      await ffmpeg.writeFile(input, await fetchFile(file));
      await ffmpeg.exec([
        "-i", input,
        "-c:v", "libx264",
        "-crf", "26",
        "-preset", "slow",
        "-c:a", "copy",
        "-movflags", "+faststart",
        output
      ]);
      const data: Uint8Array = await ffmpeg.readFile(output);
      const blob = new Blob([data.buffer], { type: "video/mp4" });
      setNewSize(blob.size);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `compressed-${file.name}`;
      a.click();
      URL.revokeObjectURL(a.href);
      setStatus("done");
    } catch { setStatus("error"); }
  };

  return (
    <section id="compress" className="relative py-32 px-6">
      <div className="max-w-4xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.8 }}
          className="glass-strong rounded-3xl p-8 md:p-12">
          <span className="font-mono text-xs tracking-[0.4em] text-blue-ice">— 03 / KOMPRES VIDEO</span>
          <h2 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight">
            ukuran turun. <span className="text-blue-glow">kualitas tetap.</span>
          </h2>
          <p className="mt-3 text-white/50 text-sm">resolusi & fps dipertahankan. CRF 26, preset slow, audio copy. hasil bersih, tanpa noise.</p>

          <label className="mt-8 block">
            <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
            <div className="glass rounded-2xl p-8 border-dashed border-2 border-white/10 hover:border-blue-glow/40 transition text-center cursor-pointer">
              <FileVideo size={32} className="mx-auto text-blue-glow" />
              <div className="mt-3 text-sm text-white/70">{file ? file.name : "klik untuk pilih video"}</div>
              {file && <div className="mt-1 text-xs text-white/40">{(file.size / 1024 / 1024).toFixed(2)} MB</div>}
            </div>
          </label>

          <button onClick={run} disabled={!file || status === "running"}
            className="mt-6 w-full px-6 py-3 rounded-full bg-blue-glow text-white text-sm font-medium shadow-glow disabled:opacity-50 flex items-center justify-center gap-2">
            {status === "running" ? <><Loader2 size={16} className="animate-spin" /> Memproses...</> : <><Minimize2 size={16} /> Kompres Sekarang</>}
          </button>

          <AnimatePresence>
            {status === "running" && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0 }}
                className="mt-6">
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <motion.div className="h-full bg-gradient-to-r from-blue-deep to-blue-glow"
                    animate={{ width: `${progress}%` }} transition={{ duration: 0.2 }} />
                </div>
                <div className="mt-2 text-xs font-mono text-white/50">{progress}%</div>
              </motion.div>
            )}
          </AnimatePresence>

          {status === "done" && (
            <div className="mt-6 glass rounded-2xl p-4 text-sm flex items-center gap-2">
              <CheckCircle2 size={16} className="text-blue-glow" />
              <span className="text-white/80">
                selesai. {(origSize/1024/1024).toFixed(1)} MB → {(newSize/1024/1024).toFixed(1)} MB ({Math.round((1 - newSize/origSize)*100)}% lebih kecil)
              </span>
            </div>
          )}
          {status === "error" && (
            <div className="mt-6 glass rounded-2xl p-4 text-sm flex items-center gap-2">
              <AlertCircle size={16} className="text-red-400" />
              <span className="text-white/60">gagal memproses. coba video lain atau refresh.</span>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
