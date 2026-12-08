"use client";
import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Downloader from "@/components/Downloader";
import MusicDownloader from "@/components/MusicDownloader";
import Compressor from "@/components/Compressor";
import Footer from "@/components/Footer";

export default function Home() {
  useEffect(() => {
    (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      gsap.utils.toArray<HTMLElement>("section").forEach((sec) => {
        gsap.fromTo(sec, { opacity: 0, y: 60 }, {
          opacity: 1, y: 0, duration: 1, ease: "power3.out",
          scrollTrigger: { trigger: sec, start: "top 85%", toggleActions: "play none none reverse" }
        });
      });
      ScrollTrigger.refresh();
    })();
  }, []);

  return (
    <main className="relative">
      <Navbar />
      <Hero />
      <About />
      <Downloader />
      <MusicDownloader />
      <Compressor />
      <Footer />
    </main>
  );
}
