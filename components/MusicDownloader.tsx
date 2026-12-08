"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Music, Download, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { fetchVideoInfo, downloadFile } from "@/lib/api";

export default function MusicDownloader() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<{ title: string; options: any[] } | null>(null);
  const [status, setStatus] = useState<"idle"|"downloading"|"done"|"error">("idle");

  const fetchInfo = async () => {
    if (!url) return;
    setLoading(true); setInfo(null);
    try { setInfo(await fetchVideoInfo(url)); }
    catch { setStatus("error"); }
    finally { setLoading(false); }
  };

  const grab = async () => {
    if (!info) return;
    const audio = info.options.find((o) => o.format?.includes("audio")) || info.options[0];
    setStatus("downloading");
    try { await downloadFile(audio.url, `${info.title}.mp3`); setStatus("done"); }
    catch { setStatus("error"); }
  };

  return (
    <section id="music" className="relative py-32 px-6">
      <div className="max-w-4xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.8 }}
          className="glass-strong rounded-3xl p-8 md:p-12">
          <span className="font-mono text-xs tracking-[0.4em] text-blue-ice">— 02 / UNDUH LAGU</span>
          <h2 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight">
            ambil audio. <span className="text-blue-glow">tanpa noise.</span>
          </h2>
          <p className="mt-3 text-white/50 text-sm">ekstrak audio dari youtube, tiktok, ig, fb, twitter/x — langsung mp3.</p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 glass rounded-full px-5 py-3 flex items-center gap-3">
              <Music size={16} className="text-white/40" />
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..."
                className="bg-transparent outline-none text-sm flex-1 placeholder:text-white/30" />
            </div>
            <button onClick={fetchInfo} disabled={loading}
              className="px-6 py-3 rounded-full bg-blue-glow text-white text-sm font-medium shadow-glow disabled:opacity-50 flex items-center justify-center gap-2">
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Ambil Info"}
            </button>
          </div>

          {loading && (
            <div className="mt-6 space-y-3">
              <div className="skeleton h-4 w-1/2 rounded" />
              <div className="skeleton h-4 w-1/3 rounded" />
            </div>
          )}

          <AnimatePresence>
            {info && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="mt-6 glass rounded-2xl p-5">
                <div className="font-medium text-sm truncate">{info.title}</div>
                <button onClick={grab}
                  className="mt-4 px-6 py-3 rounded-full bg-blue-glow text-white text-sm font-medium shadow-glow flex items-center justify-center gap-2">
                  <Download size={16} /> Unduh MP3
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {status !== "idle" && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="mt-4 text-sm flex items-center gap-2">
                {status === "downloading" && <><Loader2 size={14} className="animate-spin text-blue-ice" /> <span className="text-white/60">mengunduh ke folder Download...</span></>}
                {status === "done" && <><CheckCircle2 size={14} className="text-blue-glow" /> <span className="text-white/80">selesai. mp3 ada di folder Download.</span></>}
                {status === "error" && <><AlertCircle size={14} className="text-red-400" /> <span className="text-white/60">gagal. cek link atau backend.</span></>}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
