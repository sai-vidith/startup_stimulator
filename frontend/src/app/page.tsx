"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import audio from "@/lib/audio";
import { Play, Shield, TrendingUp, Users, Clock, Award, ChevronRight } from "lucide-react";

export default function LandingPage() {
  const [hoveredCTA, setHoveredCTA] = useState<string | null>(null);

  useEffect(() => {
    // Play subtle entry sound
    setTimeout(() => {
      audio.playBeep(330, 0.2);
      setTimeout(() => audio.playBeep(440, 0.3), 150);
    }, 500);
  }, []);

  const handleCTAHover = (cta: string) => {
    setHoveredCTA(cta);
    audio.playBeep(600, 0.03);
  };

  return (
    <div className="relative min-h-screen bg-[#05070D] cyber-grid overflow-hidden flex flex-col justify-between">
      {/* Background Neon Orbs */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] radial-glow-cyan pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] radial-glow-gold pointer-events-none translate-x-1/2 translate-y-1/2" />
      
      {/* Scanline CRT simulation */}
      <div className="absolute inset-0 scanline pointer-events-none opacity-10" />

      {/* Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center border-b border-cyan-500/10">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-cyan-400 animate-neon-pulse" />
          <div className="font-mono text-xs tracking-widest text-cyan-400 font-bold uppercase">
            Runway • TechnoVista Simulation
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-mono text-gray-500 tracking-wider">ORGANIZED BY</div>
          <div className="text-xs font-mono font-bold text-gray-300">VJ DATAQUESTERS @ VNR VJIET</div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-6 py-16 flex-grow flex flex-col justify-center items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-400/20 bg-cyan-950/20 text-cyan-400 text-xs font-mono mb-6 uppercase tracking-widest">
          <Award size={14} /> Version 1.0 Live Multiplayer Simulator
        </div>

        {/* Title */}
        <h1 className="text-7xl md:text-9xl font-extrabold tracking-tighter text-white uppercase relative mb-4">
          <span className="bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent filter drop-shadow-[0_0_15px_rgba(0,229,255,0.4)]">
            Runway
          </span>
        </h1>

        <p className="text-lg md:text-xl font-mono text-gray-400 max-w-2xl mb-12 tracking-wide leading-relaxed">
          Build. Compete. Negotiate. Survive.<br />
          <span className="text-cyan-400 font-semibold">TechnoVista's flagship 3-hour corporate strategy war game.</span>
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-16 relative z-20">
          <Link
            href="/auth"
            onMouseEnter={() => handleCTAHover("auth")}
            onMouseLeave={() => setHoveredCTA(null)}
            className="px-8 py-4 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold tracking-wider transition-all duration-300 flex items-center justify-center gap-2 group cursor-pointer"
            style={{ boxShadow: hoveredCTA === "auth" ? "0 0 25px rgba(0,229,255,0.7)" : "none" }}
          >
            <Play size={18} fill="currentColor" />
            ENTER TERMINAL
            <ChevronRight size={18} className="transform group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            href="/live"
            onMouseEnter={() => handleCTAHover("live")}
            onMouseLeave={() => setHoveredCTA(null)}
            className="px-8 py-4 rounded border border-cyan-400/30 hover:border-cyan-400 bg-cyan-950/20 hover:bg-cyan-950/40 text-cyan-400 font-bold tracking-wider transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
            style={{ boxShadow: hoveredCTA === "live" ? "0 0 20px rgba(0,229,255,0.2)" : "none" }}
          >
            <Clock size={18} />
            LIVE DASHBOARD
          </Link>
        </div>

        {/* Live Simulation Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-4xl border-t border-b border-cyan-500/10 py-8 px-4 bg-slate-950/40 backdrop-blur-sm rounded-lg">
          <div className="flex flex-col items-center">
            <Users className="text-cyan-400 mb-2" size={24} />
            <span className="text-2xl md:text-3xl font-bold text-white">60</span>
            <span className="text-xs font-mono text-gray-500 uppercase tracking-widest mt-1">Participants</span>
          </div>
          <div className="flex flex-col items-center border-l border-cyan-500/10">
            <Shield className="text-cyan-400 mb-2" size={24} />
            <span className="text-2xl md:text-3xl font-bold text-white">6</span>
            <span className="text-xs font-mono text-gray-500 uppercase tracking-widest mt-1">Companies</span>
          </div>
          <div className="flex flex-col items-center border-l border-cyan-500/10">
            <TrendingUp className="text-cyan-400 mb-2" size={24} />
            <span className="text-2xl md:text-3xl font-bold text-white">1M VC</span>
            <span className="text-xs font-mono text-gray-500 uppercase tracking-widest mt-1">Virtual Economy</span>
          </div>
          <div className="flex flex-col items-center border-l border-cyan-500/10">
            <Clock className="text-cyber-gold mb-2" size={24} />
            <span className="text-2xl md:text-3xl font-bold text-cyber-gold">3 HRS</span>
            <span className="text-xs font-mono text-gray-500 uppercase tracking-widest mt-1">Simulation</span>
          </div>
        </div>
      </main>

      {/* Skyline Illustration & Footer */}
      <footer className="relative z-10 w-full bg-[#05070D] border-t border-cyan-500/10">
        {/* Animated Skyline SVG */}
        <div className="w-full h-16 md:h-24 overflow-hidden relative opacity-10">
          <svg className="absolute bottom-0 w-full h-full" viewBox="0 0 1200 100" preserveAspectRatio="none">
            <path d="M0,100 L0,40 L40,40 L40,70 L80,70 L80,30 L110,30 L110,60 L140,60 L140,20 L180,20 L180,80 L220,80 L220,10 L270,10 L270,50 L310,50 L310,80 L350,80 L350,30 L400,30 L400,90 L450,90 L450,15 L500,15 L500,70 L540,70 L540,40 L590,40 L590,85 L640,85 L640,25 L680,25 L680,60 L730,60 L730,5 L790,5 L790,75 L840,75 L840,35 L890,35 L890,90 L940,90 L940,20 L990,20 L990,65 L1040,65 L1040,30 L1100,30 L1100,70 L1150,70 L1150,40 L1200,40 L1200,100 Z" fill="#00E5FF" />
          </svg>
        </div>
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row justify-between items-center text-xs font-mono text-gray-500 gap-4">
          <div>© 2026 VJ DataQuesters. VNR Vignana Jyothi Institute of Engineering and Technology.</div>
          <div className="flex gap-6">
            <span className="hover:text-cyan-400 cursor-pointer">RULES</span>
            <span className="hover:text-cyan-400 cursor-pointer">TIMELINE</span>
            <span className="hover:text-cyan-400 cursor-pointer">SUPPORT</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
