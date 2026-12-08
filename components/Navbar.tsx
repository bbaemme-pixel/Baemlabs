"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Download, Music, Minimize2, Home, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { id: "hero", label: "Home", icon: Home },
  { id: "download", label: "Unduh", icon: Download },
  { id: "music", label: "Lagu", icon: Music },
  { id: "compress", label: "Kompres", icon: Minimize2 }
];

export default function Navbar() {
  const [active, setActive] = useState("hero");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    links.forEach((l) => { const el = document.getElementById(l.id); if (el) obs.observe(el); });
    return () => { window.removeEventListener("scroll", onScroll); obs.disconnect(); };
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setOpen(false);
  };

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 gpu"
    >
      <div className={cn(
        "flex items-center gap-1 rounded-full px-2 py-2 transition-all duration-500",
        scrolled ? "glass-strong shadow-glow" : "glass"
      )}>
        <div className="px-3 font-mono text-xs tracking-[0.25em] text-blue-ice whitespace-nowrap">
          BAEM<span className="text-white">LABS</span>
        </div>
        <div className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <button key={l.id} onClick={() => scrollTo(l.id)}
              className={cn(
                "relative flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium transition-colors",
                active === l.id ? "text-white" : "text-white/55 hover:text-white/90"
              )}>
              {active === l.id && (
                <motion.span layoutId="pill" className="absolute inset-0 rounded-full bg-blue-glow/25 border border-blue-glow/40"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }} />
              )}
              <l.icon size={14} className="relative z-10" />
              <span className="relative z-10">{l.label}</span>
            </button>
          ))}
        </div>
        <button onClick={() => setOpen((v) => !v)} className="md:hidden p-2 rounded-full text-white/80">
          {open ? <X size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {open && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="md:hidden mt-2 glass-strong rounded-2xl p-2 flex flex-col gap-1">
          {links.map((l) => (
            <button key={l.id} onClick={() => scrollTo(l.id)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-white/80 hover:bg-white/5">
              <l.icon size={14} />{l.label}
            </button>
          ))}
        </motion.div>
      )}
    </motion.nav>
  );
}
