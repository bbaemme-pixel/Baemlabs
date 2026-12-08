"use client";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

export default function Hero() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      if (!wrapRef.current) return;
      const y = window.scrollY;
      wrapRef.current.style.transform = `translate3d(0,${y * 0.35}px,0) scale(${1 + y * 0.0004})`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section id="hero" className="relative h-[100svh] w-full overflow-hidden">
      <div ref={wrapRef} className="absolute inset-0 gpu">
        <video ref={videoRef} autoPlay muted loop playsInline
          className="absolute inset-0 h-full w-full object-cover">
          <source src="/mpg1.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-ink/60 to-ink" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(59,130,246,0.25),transparent_60%)]" />
      </div>

      <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6">
        <motion.span initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="font-mono text-xs tracking-[0.5em] text-blue-ice mb-6">
          STUDIO · EST. 2024
        </motion.span>

        <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="text-[clamp(3rem,12vw,9rem)] font-bold leading-[0.9] tracking-tighter">
          <span className="bg-gradient-to-b from-white via-white to-blue-ice/40 bg-clip-text text-transparent">
            baemlabs
          </span>
        </motion.h1>

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.8 }}
          className="mt-6 max-w-md text-sm md:text-base text-white/60 font-light">
          download tanpa watermark. kompres tanpa kehilangan detail. semua langsung ke folder Download.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.1 }} className="mt-10 flex gap-3">
          <button onClick={() => document.getElementById("download")?.scrollIntoView({ behavior: "smooth" })}
            className="group relative px-6 py-3 rounded-full bg-blue-glow text-white text-sm font-medium overflow-hidden shadow-glow">
            <span className="relative z-10">Mulai Unduh</span>
            <span className="absolute inset-0 bg-gradient-to-r from-blue-deep to-blue-glow opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
          <button onClick={() => document.getElementById("compress")?.scrollIntoView({ behavior: "smooth" })}
            className="px-6 py-3 rounded-full glass text-sm font-medium text-white/80 hover:text-white transition-colors">
            Kompres Video
          </button>
        </motion.div>
      </div>

      <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/40">
        <ChevronDown size={20} />
      </motion.div>
    </section>
  );
}
