"use client";
import { motion } from "framer-motion";
import { Sparkles, Cpu, Globe } from "lucide-react";

const facts = [
  { icon: Cpu, label: "Origin", value: "Dibangun dari nol, tanpa framework berat. cut clean." },
  { icon: Globe, label: "Basis", value: "Studio digital independen — fokus utility, bukan dekorasi." },
  { icon: Sparkles, label: "Prinsip", value: "Alat yang dipakai, bukan dipamerkan." }
];

export default function About() {
  return (
    <section id="about" className="relative py-32 px-6">
      <div className="max-w-5xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.8 }}
          className="glass-strong rounded-3xl p-8 md:p-14">
          <span className="font-mono text-xs tracking-[0.4em] text-blue-ice">— ORIGIN</span>
          <h2 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight">
            dari blank, jadi <span className="text-blue-glow">steel</span>.
          </h2>
          <p className="mt-6 text-white/60 leading-relaxed max-w-2xl">
            baemlabs lahir dari satu obsesi: alat yang bekerja cepat, bersih, dan tidak berisik.
            setiap fitur di sini dibuat untuk satu tujuan — memindahkan file dari internet ke
            perangkatmu, tanpa drama, tanpa watermark, tanpa kompromi.
          </p>

          <div className="mt-10 grid md:grid-cols-3 gap-4">
            {facts.map((f, i) => (
              <motion.div key={f.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="glass rounded-2xl p-5">
                <f.icon size={20} className="text-blue-glow" />
                <div className="mt-3 font-mono text-[10px] tracking-[0.3em] text-white/40">{f.label.toUpperCase()}</div>
                <div className="mt-1 text-sm text-white/80">{f.value}</div>
              </motion.div>
            ))}
          </div>

          <blockquote className="mt-12 border-l-2 border-blue-glow/50 pl-6 text-lg md:text-xl italic text-white/70">
            "teks yang tajam tidak butuh suara keras. cukup satu potongan, dan pintu terbuka."
          </blockquote>
        </motion.div>
      </div>
    </section>
  );
}
