"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/useGameStore";
import audio from "@/lib/audio";
import { 
  Play, Pause, Plus, Shield, Megaphone, RotateCcw, AlertTriangle, 
  UserCheck, Award, TrendingUp, HelpCircle, Terminal
} from "lucide-react";

export default function AdminDashboard() {
  const router = useRouter();
  const { 
    token, 
    user, 
    phase, 
    phaseEndTime, 
    isPaused, 
    isFrozen, 
    fetchMe, 
    initSocket 
  } = useGameStore();

  const [newsTitle, setNewsTitle] = useState("");
  const [newsMessage, setNewsMessage] = useState("");
  const [newsPriority, setNewsPriority] = useState("HIGH");

  // Auction form
  const [auctionName, setAuctionName] = useState("GPU Cluster");
  const [auctionCategory, setAuctionCategory] = useState("RESOURCE");
  const [auctionBasePrice, setAuctionBasePrice] = useState(150);
  const [auctionDuration, setAuctionDuration] = useState(60);
  const [activeAuction, setActiveAuction] = useState<any>(null);

  // Time remaining
  const [timeLeft, setTimeLeft] = useState(0);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  useEffect(() => {
    if (!token) {
      router.push("/auth");
      return;
    }
    fetchMe().then(u => {
      if (u && u.role !== "ADMIN") {
        router.push("/auth");
      }
    });
    initSocket();
    fetchAuditLogs();
    fetchActiveAuction();
    
    const logsInterval = setInterval(fetchAuditLogs, 5000);
    const auctionInterval = setInterval(fetchActiveAuction, 3000);
    return () => {
      clearInterval(logsInterval);
      clearInterval(auctionInterval);
    };
  }, [token]);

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

  const fetchAuditLogs = async () => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchActiveAuction = async () => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/auction/active`);
      if (res.ok) {
        const data = await res.json();
        setActiveAuction(data.active ? data : null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePhaseChange = async (targetPhase: string, duration: number) => {
    audio.playBeep(440, 0.1);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/admin/phase?phase=${targetPhase}&duration_minutes=${duration}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        audio.playSuccess();
        fetchAuditLogs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOverride = async (action: string) => {
    audio.playBeep(350, 0.1);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/admin/override/${action}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        audio.playAlert();
        fetchAuditLogs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleBroadcastNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitle || !newsMessage) return;
    audio.playBeep(440, 0.08);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/admin/breaking-news`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title: newsTitle, message: newsMessage, priority: newsPriority })
      });
      if (res.ok) {
        audio.playAlert();
        setNewsTitle("");
        setNewsMessage("");
        fetchAuditLogs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleConcludeQuiz = async () => {
    audio.playBeep(523, 0.12);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/admin/quiz/conclude`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        audio.playSuccess();
        fetchAuditLogs();
        alert("CEO Qualifier Concluded. Top 6 users promoted to CEO role.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleListAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    audio.playBeep(440, 0.08);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/admin/auction/list`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: auctionName,
          category: auctionCategory,
          base_price: auctionBasePrice,
          duration_seconds: auctionDuration
        })
      });
      if (res.ok) {
        audio.playAlert();
        fetchActiveAuction();
        fetchAuditLogs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCloseAuction = async () => {
    audio.playBeep(440, 0.1);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/admin/auction/close`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        audio.playSuccess();
        fetchActiveAuction();
        fetchAuditLogs();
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

  return (
    <div className="min-h-screen bg-[#05070D] text-gray-100 p-6 font-mono relative">
      <div className="absolute inset-0 scanline pointer-events-none opacity-5" />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-red-500/20 pb-6 mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2 text-red-500 font-bold uppercase tracking-wider text-sm">
            <Shield size={18} /> Admin Commander Console
          </div>
          <h1 className="text-3xl font-black text-white mt-1 uppercase">Runway Simulator Override</h1>
        </div>

        {/* Global Game Status Displays */}
        <div className="flex gap-4">
          <div className="border border-red-500/20 bg-red-950/20 px-4 py-2 rounded text-red-500">
            <div className="text-[10px] text-gray-500">CURRENT GAME PHASE</div>
            <div className="text-lg font-extrabold tracking-widest">{phase}</div>
          </div>

          <div className="border border-cyan-500/20 bg-cyan-950/20 px-4 py-2 rounded text-cyan-400">
            <div className="text-[10px] text-gray-500">PHASE CLOCK REMAINING</div>
            <div className="text-lg font-bold">{formatTime(timeLeft)}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column 1: Phase Control Panel & Announcements */}
        <div className="space-y-8 lg:col-span-1">
          {/* Phase Control */}
          <div className="glass-card rounded-lg border border-red-500/20 p-6 relative">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-red-500/40" />
            <h2 className="text-lg font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Play size={16} /> Phase Controller
            </h2>
            
            <div className="grid grid-cols-1 gap-2.5">
              {[
                { name: "REGISTRATION", label: "01. Registration Phase", time: 10 },
                { name: "QUIZ", label: "02. CEO Quiz Rounds", time: 8 },
                { name: "HIRING", label: "03. Talent Recruitment", time: 15 },
                { name: "IDEA_AUCTION", label: "04. Startup Idea Bidding", time: 15 },
                { name: "RESOURCE_AUCTION", label: "05. Resource Auctions", time: 15 },
                { name: "STRATEGY", label: "06. Venture strategy", time: 10 },
                { name: "NEGOTIATION", label: "07. Alliances & Trading", time: 20 },
                { name: "PITCH_PREP", label: "08. Pitch Decks Prep", time: 15 },
                { name: "PITCHING", label: "09. Shark Tank Pitching", time: 30 },
                { name: "COMPLETED", label: "10. Concluding results", time: 5 },
              ].map((pInfo) => {
                const isActive = phase === pInfo.name;
                return (
                  <button
                    key={pInfo.name}
                    onClick={() => handlePhaseChange(pInfo.name, pInfo.time)}
                    className={`p-3 rounded border text-left text-xs transition-all cursor-pointer flex justify-between items-center ${isActive ? "bg-red-500/20 border-red-500 text-white font-extrabold" : "bg-[#081120]/40 border-cyan-500/10 text-gray-400 hover:border-cyan-500/30"}`}
                  >
                    <span>{pInfo.label}</span>
                    <span className="text-[10px] opacity-75">{pInfo.time}m</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conclude Quiz for CEO */}
          {phase === "QUIZ" && (
            <div className="glass-card rounded-lg border border-yellow-500/20 p-6">
              <h3 className="text-sm font-bold text-yellow-500 mb-2 uppercase flex items-center gap-1.5">
                <UserCheck size={16} /> Quiz Processor
              </h3>
              <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                Conclude the current quiz and automatically promote the top 6 scoring participants to CEO status.
              </p>
              <button
                onClick={handleConcludeQuiz}
                className="w-full py-2.5 rounded bg-yellow-500 hover:bg-yellow-400 text-black font-extrabold text-xs cursor-pointer uppercase tracking-wider"
              >
                PROMOTE TOP 6 CEOs
              </button>
            </div>
          )}

          {/* Breaking News form */}
          <div className="glass-card rounded-lg border border-cyan-500/20 p-6">
            <h2 className="text-lg font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Megaphone size={16} /> Broadcast Breaking News
            </h2>
            
            <form onSubmit={handleBroadcastNews} className="space-y-4">
              <div>
                <label className="block text-[10px] text-cyan-400 uppercase mb-1">Headline</label>
                <input
                  type="text"
                  required
                  placeholder="Government Announces Subsidy"
                  value={newsTitle}
                  onChange={e => setNewsTitle(e.target.value)}
                  className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2.5 rounded text-xs outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-[10px] text-cyan-400 uppercase mb-1">Details</label>
                <textarea
                  required
                  rows={3}
                  placeholder="AI startups receive +150 Venture Coins subsidy immediately."
                  value={newsMessage}
                  onChange={e => setNewsMessage(e.target.value)}
                  className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2.5 rounded text-xs outline-none focus:border-cyan-400 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs cursor-pointer uppercase tracking-wider"
              >
                TRANSMIT BROADCST
              </button>
            </form>
          </div>
        </div>

        {/* Column 2: Emergency Overrides & Live Auction Panel */}
        <div className="space-y-8 lg:col-span-1">
          {/* Emergency Overrides */}
          <div className="glass-card rounded-lg border border-red-500/30 p-6 relative">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-red-600" />
            <h2 className="text-lg font-bold text-red-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <AlertTriangle size={16} /> System Overrides
            </h2>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleOverride("pause")}
                disabled={isPaused}
                className="p-2.5 rounded border border-red-500/20 bg-red-950/20 text-red-500 hover:bg-red-950/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Pause size={14} /> PAUSE CLOCK
              </button>
              <button
                onClick={() => handleOverride("resume")}
                disabled={!isPaused}
                className="p-2.5 rounded border border-green-500/20 bg-green-950/20 text-green-400 hover:bg-green-950/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Play size={14} fill="currentColor" /> RESUME CLOCK
              </button>
              <button
                onClick={() => handleOverride("extend")}
                className="p-2.5 rounded border border-cyan-500/20 bg-cyan-950/20 text-cyan-400 hover:bg-cyan-950/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} /> EXTEND +5 MIN
              </button>
              <button
                onClick={() => handleOverride("rollback")}
                className="p-2.5 rounded border border-amber-500/20 bg-amber-950/20 text-amber-500 hover:bg-amber-950/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                title="Rollback coins and scores to previous phase"
              >
                <RotateCcw size={14} /> ROLLBACK PHASE
              </button>
              
              <button
                onClick={() => handleOverride(isFrozen ? "unfreeze" : "freeze")}
                className={`col-span-2 p-3 rounded border text-xs font-bold cursor-pointer uppercase ${isFrozen ? "bg-green-500/20 border-green-400 text-green-400" : "bg-red-500/20 border-red-400 text-red-500 animate-pulse"}`}
              >
                {isFrozen ? "UNFREEZE ALL OPERATIONS" : "EMERGENCY SYSTEM FREEZE"}
              </button>
            </div>
          </div>

          {/* Auction Control */}
          <div className="glass-card rounded-lg border border-cyan-500/20 p-6">
            <h2 className="text-lg font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Award size={16} /> Auction Manager
            </h2>

            {activeAuction ? (
              <div className="bg-cyan-950/20 border border-cyan-500/20 rounded p-4 mb-4 text-xs font-mono space-y-2">
                <div className="text-[10px] text-gray-500 uppercase">ACTIVE AUCTION ITEM</div>
                <div className="text-white font-bold text-sm uppercase">{activeAuction.name}</div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Current Bid:</span>
                  <span className="text-yellow-500 font-bold">{activeAuction.current_bid} VC</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">High Bidder:</span>
                  <span className="text-cyan-400 font-bold">{activeAuction.highest_bidder_name}</span>
                </div>
                <button
                  onClick={handleCloseAuction}
                  className="w-full py-2.5 bg-red-500 hover:bg-red-400 text-black font-extrabold text-xs rounded mt-2 cursor-pointer uppercase"
                >
                  CLOSE BIDDING & AWARD
                </button>
              </div>
            ) : (
              <form onSubmit={handleListAuction} className="space-y-4">
                <div>
                  <label className="block text-[10px] text-cyan-400 uppercase mb-1">Pre-Defined Asset Type</label>
                  <select
                    value={auctionName}
                    onChange={e => {
                      setAuctionName(e.target.value);
                      // Auto configure cost categories
                      if (e.target.value.includes("Idea")) {
                        setAuctionCategory("IDEA");
                        setAuctionBasePrice(150);
                      } else {
                        setAuctionCategory("RESOURCE");
                        setAuctionBasePrice(120);
                      }
                    }}
                    className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2 rounded text-xs outline-none"
                  >
                    <option value="AI Tutor Idea">AI Tutor Idea (Base: 100)</option>
                    <option value="Smart Traffic Idea">Smart Traffic Idea (Base: 150)</option>
                    <option value="AgriTech AI Idea">AgriTech AI Idea (Base: 200)</option>
                    <option value="Health AI Idea">Health AI Idea (Base: 250)</option>
                    <option value="Drone Logistics Idea">Drone Logistics Idea (Base: 300)</option>
                    <option value="Campus Assistant Idea">Campus Assistant Idea (Base: 150)</option>
                    <option value="GPU Cluster">GPU Cluster (Base: 150)</option>
                    <option value="Cloud Credits">Cloud Credits (Base: 100)</option>
                    <option value="Marketing Agency">Marketing Agency (Base: 100)</option>
                    <option value="Patent Lawyer">Patent Lawyer (Base: 80)</option>
                    <option value="Investor Mentor">Investor Mentor (Base: 120)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-cyan-400 uppercase mb-1">Base Price</label>
                    <input
                      type="number"
                      required
                      value={auctionBasePrice}
                      onChange={e => setAuctionBasePrice(parseInt(e.target.value))}
                      className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2 rounded text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-cyan-400 uppercase mb-1">Timer (Sec)</label>
                    <input
                      type="number"
                      required
                      value={auctionDuration}
                      onChange={e => setAuctionDuration(parseInt(e.target.value))}
                      className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2 rounded text-xs outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs cursor-pointer uppercase tracking-wider"
                >
                  LAUNCH LIVE AUCTION
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Column 3: Live Audit Log Stream */}
        <div className="space-y-8 lg:col-span-1">
          <div className="glass-card rounded-lg border border-cyan-500/20 p-6 h-[600px] flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                <Terminal size={16} /> Audit Stream Logs
              </h2>
              
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-2 text-[10px] font-mono leading-relaxed">
                {auditLogs.length === 0 ? (
                  <div className="text-center text-gray-500 py-10">NO LOGS LOGGED YET</div>
                ) : (
                  auditLogs.map((log) => (
                    <div key={log.id} className="border-b border-cyan-500/5 pb-2 text-gray-400">
                      <div className="flex justify-between text-[8px] text-gray-500">
                        <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                        <span className="text-red-500 font-bold">{log.action_type}</span>
                      </div>
                      <div className="mt-0.5 text-white">
                        Actor: #{log.actor_id || "System"} ➔ Target: {log.target_type || "N/A"} (#{log.target_id || "0"})
                      </div>
                      {log.payload && Object.keys(log.payload).length > 0 && (
                        <div className="text-cyan-400/70 text-[9px] mt-0.5 max-w-xs truncate">
                          Data: {JSON.stringify(log.payload)}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div className="text-[9px] text-gray-500 text-center uppercase tracking-wider border-t border-cyan-500/10 pt-4">
              Realtime stream synced via SQLite log trigger
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
