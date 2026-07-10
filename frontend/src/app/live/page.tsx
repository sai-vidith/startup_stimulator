"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/useGameStore";
import audio from "@/lib/audio";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer 
} from "recharts";
import { Clock, TrendingUp, Gavel, Megaphone, Activity, BarChart2 } from "lucide-react";

export default function LiveAuditoriumPage() {
  const { 
    phase, 
    phaseEndTime, 
    leaderboard, 
    activeAuction, 
    isConnected,
    initSocket 
  } = useGameStore();

  const [timeLeft, setTimeLeft] = useState(0);
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    initSocket();
    fetchLeaderboardAndEvents();
    
    const interval = setInterval(() => {
      fetchLeaderboardAndEvents();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Time remaining
  useEffect(() => {
    if (!phaseEndTime) return;
    const calculateTime = () => {
      const remaining = Math.max(0, Math.floor((new Date(phaseEndTime).getTime() - Date.now()) / 1000));
      setTimeLeft(remaining);
    };
    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [phaseEndTime]);

  const fetchLeaderboardAndEvents = async () => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const resLeader = await fetch(`${API_BASE}/api/live/leaderboard`);
      if (resLeader.ok) {
        const data = await resLeader.json();
        // Zustand handles updates, but we force fetch for live screen fallback
        useGameStore.setState({ leaderboard: data });
      }

      const resEvents = await fetch(`${API_BASE}/api/live/events`);
      if (resEvents.ok) {
        const data = await resEvents.json();
        setEvents(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Map leaderboard for Recharts data
  const chartData = leaderboard.map(c => ({
    name: c.name.substring(0, 12),
    valuation: c.valuation
  }));

  // Find the top news to display in the scrolling footer ticker
  const latestNews = events.length > 0 ? events[0].message : "RUNWAY ACCELERATOR SIMULATOR INITIALIZED • HOSTED BY VJ DATAQUESTERS";

  return (
    <div className="min-h-screen bg-[#05070D] text-gray-100 flex flex-col justify-between p-6 font-mono overflow-hidden relative">
      {/* Glow Orbs */}
      <div className="absolute top-10 left-10 w-[400px] h-[400px] radial-glow-cyan pointer-events-none opacity-20" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] radial-glow-gold pointer-events-none opacity-10" />
      
      {/* Scanline CRT simulation */}
      <div className="absolute inset-0 scanline pointer-events-none opacity-5" />

      {/* Auditorium Header */}
      <header className="flex justify-between items-center border-b border-cyan-500/10 pb-4 mb-6 z-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">VJ DATAQUESTERS @ VNR VJIET PRESENT</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-widest uppercase">
            Runway Live Boardroom
          </h1>
        </div>

        {/* Dynamic State Clock */}
        <div className="flex gap-4">
          <div className="glass-card px-5 py-2.5 rounded border border-cyan-500/10 text-center min-w-40">
            <div className="text-[9px] text-gray-500 uppercase tracking-widest flex items-center justify-center gap-1">
              <Activity size={10} className="text-cyan-400" /> Active Phase
            </div>
            <div className="text-lg font-black text-cyan-400 mt-0.5 tracking-wider">{phase}</div>
          </div>
          
          <div className="glass-card px-5 py-2.5 rounded border border-red-500/20 bg-red-950/15 text-center min-w-36 text-red-500">
            <div className="text-[9px] text-red-500/60 uppercase tracking-widest flex items-center justify-center gap-1">
              <Clock size={10} className="animate-pulse" /> Round Clock
            </div>
            <div className="text-lg font-black mt-0.5">{formatTime(timeLeft)}</div>
          </div>
        </div>
      </header>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-grow mb-6 z-10">
        
        {/* Left Half: Live Leaderboard (Col-span 7) */}
        <div className="lg:col-span-7 glass-card rounded-lg border border-cyan-500/15 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <TrendingUp size={16} className="text-cyan-400" /> Startup Valuations Scoreboard
            </h2>

            <div className="space-y-2.5">
              {leaderboard.map((item, idx) => (
                <div 
                  key={item.id} 
                  className={`flex justify-between items-center p-3 rounded border transition-all ${idx === 0 ? "bg-yellow-500/5 border-yellow-500/30 text-yellow-400" : "bg-[#081120]/30 border-cyan-500/10"}`}
                  style={{ boxShadow: idx === 0 ? "0 0 15px rgba(245, 179, 1, 0.1)" : "none" }}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-black ${idx === 0 ? "text-yellow-500" : "text-cyan-400"}`}>
                      #{(idx + 1).toString().padStart(2, "0")}
                    </span>
                    <div>
                      <div className="text-sm font-extrabold uppercase text-white">{item.name}</div>
                      <div className="text-[9px] text-gray-500 uppercase mt-0.5">CEO: {item.ceo} • Teammates: {item.members_count}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className={`text-base font-black ${idx === 0 ? "text-yellow-500" : "text-cyan-400"}`}>
                      {item.valuation} VC
                    </div>
                    <div className="flex gap-2 text-[8px] text-gray-500 mt-1 uppercase justify-end">
                      <span>Cash: {item.coins}</span>
                      <span>•</span>
                      <span>Scores: T:{item.technical} M:{item.market} I:{item.innovation} P:{item.pitch}</span>
                    </div>
                  </div>
                </div>
              ))}

              {leaderboard.length === 0 && (
                <div className="text-center text-xs text-gray-500 py-24 uppercase font-mono">
                  WAITING FOR CEOS TO REGISTER AND INCUBATE STARTUPS...
                </div>
              )}
            </div>
          </div>

          <div className="text-[9px] text-cyan-400/50 uppercase tracking-widest border-t border-cyan-500/5 pt-4">
            Valuation = Cash + Asset Values + (Innov*10 + Market*10 + Tech*10 + Pitch*20)
          </div>
        </div>

        {/* Right Half: (Col-span 5) */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-6">
          
          {/* Top Right: Live Bidding Monitor */}
          <div className="glass-card rounded-lg border border-cyan-500/15 p-6 flex-grow flex flex-col justify-between">
            <div>
              <h3 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                <Gavel size={16} className="text-cyan-400" /> Live Auction Monitor
              </h3>

              {activeAuction ? (
                <div className="space-y-4">
                  <div className="bg-[#081120]/40 border border-cyan-500/10 p-5 rounded text-center">
                    <span className="text-[9px] bg-cyan-500/25 border border-cyan-500/30 text-cyan-400 px-2 py-0.5 rounded font-bold uppercase tracking-widest">{activeAuction.category}</span>
                    <h4 className="text-xl font-black text-white mt-3 uppercase tracking-wide">{activeAuction.name}</h4>
                    <span className="text-[10px] text-gray-500 mt-1 block uppercase">MIN STARTING: {activeAuction.base_price} VC</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-cyan-500/10 bg-slate-950/40 p-3 rounded text-center">
                      <span className="text-[8px] text-gray-500 uppercase">CURRENT HIGH BID</span>
                      <div className="text-xl font-bold text-yellow-500 mt-1">{activeAuction.current_bid} VC</div>
                    </div>
                    <div className="border border-cyan-500/10 bg-slate-950/40 p-3 rounded text-center">
                      <span className="text-[8px] text-gray-500 uppercase">BIDDER STARTUP</span>
                      <div className="text-xs font-bold text-white mt-2 uppercase truncate px-2">{activeAuction.highest_bidder_name}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400/40 animate-pulse mb-3" />
                  <span className="text-xs text-gray-500 uppercase font-mono tracking-wider">
                    AUCTION ROOM STAGE CLEAR • AWAITING NEXT ASSET LISTING
                  </span>
                </div>
              )}
            </div>

            <div className="text-[8px] text-gray-500 uppercase tracking-widest text-center border-t border-cyan-500/5 pt-4">
              Real-time bids sync and extension alerts active
            </div>
          </div>

          {/* Bottom Right: Valuation Recharts Chart */}
          <div className="glass-card rounded-lg border border-cyan-500/15 p-6 h-64 flex flex-col justify-between">
            <h3 className="text-md font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
              <BarChart2 size={16} className="text-cyan-400" /> Relative Valuation Spread
            </h3>

            <div className="flex-grow w-full h-40">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="rgba(243, 244, 246, 0.4)" fontSize={9} tickLine={false} />
                    <YAxis stroke="rgba(243, 244, 246, 0.4)" fontSize={9} tickLine={false} />
                    <Tooltip cursor={{ fill: "rgba(0, 229, 255, 0.05)" }} contentStyle={{ backgroundColor: "#081120", borderColor: "rgba(0, 229, 255, 0.2)", color: "#fff", fontFamily: "monospace", fontSize: 10 }} />
                    <Bar dataKey="valuation" fill="#00E5FF" radius={[3, 3, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-xs text-gray-500 uppercase">NO CHART DATA AVAILABLE</div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Live Scrolling Breaking News Ticker */}
      <footer className="relative z-10 w-full glass-card border border-cyan-500/20 py-3.5 px-6 rounded overflow-hidden flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-xs text-red-500 font-extrabold uppercase shrink-0 border-r border-cyan-500/20 pr-4">
          <Megaphone size={14} className="animate-pulse" /> NEWS FEED
        </div>
        <div className="overflow-hidden relative flex-grow h-4 flex items-center">
          <div className="absolute whitespace-nowrap animate-[marquee_25s_linear_infinite] text-xs font-mono text-cyan-400 tracking-wider">
            {latestNews.toUpperCase()} • RUNWAY LIVE ECO SYSTEM ENGINE ONLINE • REAL-TIME LEADERBOARD TRANSITIONS ACTIVE • ORGANIZED BY VJ DATAQUESTERS •
          </div>
        </div>
      </footer>

      {/* Custom keyframe styling for marquee (Tailwind v4 marquee support fallback) */}
      <style jsx global>{`
        @keyframes marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
      `}</style>
    </div>
  );
}
