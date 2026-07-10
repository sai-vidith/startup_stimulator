"use client";

import { useEffect } from "react";
import { useGameStore } from "@/store/useGameStore";
import { Volume2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import audio from "@/lib/audio";

export default function ClientInitializer() {
  const { 
    token, 
    fetchMe, 
    initSocket, 
    cleanupSocket, 
    isConnected, 
    breakingNews 
  } = useGameStore();

  useEffect(() => {
    if (token) {
      fetchMe().then(() => {
        initSocket();
      });
    } else {
      initSocket();
    }
    return () => {
      cleanupSocket();
    };
  }, [token]);

  return (
    <>
      {/* Network Status Widget */}
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full glass-card px-3 py-1.5 text-xs font-mono border border-cyan-400/30">
        <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
        <span className={isConnected ? "text-cyan-400" : "text-red-500"}>
          {isConnected ? "RUNWAY: ONLINE" : "RUNWAY: OFFLINE"}
        </span>
        <button 
          onClick={() => audio.playBeep(440, 0.05)} 
          className="ml-1 text-cyan-400/50 hover:text-cyan-400 cursor-pointer transition-colors"
          title="Test Audio Synthesizer"
        >
          <Volume2 size={13} />
        </button>
      </div>

      {/* Breaking News Overlay (Active for 5-6s on admin broadcast) */}
      <AnimatePresence>
        {breakingNews && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md px-4"
          >
            <motion.div
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 50 }}
              className="max-w-2xl w-full border-2 border-cyan-400 p-8 rounded-lg bg-slate-950 text-center relative overflow-hidden"
              style={{ boxShadow: "0 0 30px rgba(0, 229, 255, 0.4)" }}
            >
              {/* Scanline effect */}
              <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
              
              <div className="text-red-500 text-2xl font-bold tracking-widest mb-2 animate-pulse font-mono">
                ⚡ BREAKING NEWS ⚡
              </div>
              <h2 className="text-3xl font-extrabold text-white mb-4 tracking-wide uppercase">
                {breakingNews.title}
              </h2>
              <p className="text-cyan-400 font-mono text-lg leading-relaxed bg-black/60 p-4 rounded border border-cyan-400/20">
                {breakingNews.message}
              </p>
              <div className="mt-6 text-xs font-mono text-gray-500 uppercase tracking-widest">
                Broadcasting to all terminals • Runway Live
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
