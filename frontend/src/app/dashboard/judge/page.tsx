"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/useGameStore";
import audio from "@/lib/audio";
import { Sliders, Award, Check, UserCheck, Star, ArrowRight } from "lucide-react";

export default function JudgeDashboard() {
  const router = useRouter();
  const { 
    token, 
    user, 
    phase, 
    fetchMe, 
    initSocket 
  } = useGameStore();

  const [companies, setCompanies] = useState<any[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
  
  // Scores
  const [innovation, setInnovation] = useState(5);
  const [feasibility, setFeasibility] = useState(5);
  const [scalability, setScalability] = useState(5);
  const [presentation, setPresentation] = useState(5);
  const [strategy, setStrategy] = useState(5);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      router.push("/auth");
      return;
    }
    fetchMe().then(u => {
      if (u && u.role !== "JUDGE" && u.role !== "ADMIN") {
        router.push("/auth");
      }
    });
    initSocket();
    fetchCompanies();
  }, [token]);

  const fetchCompanies = async () => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/live/leaderboard`);
      if (res.ok) {
        const data = await res.json();
        setCompanies(data);
        if (data.length > 0 && !selectedCompanyId) {
          setSelectedCompanyId(data[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSliderChange = (setter: any, val: number) => {
    setter(val);
    audio.playBeep(700, 0.02);
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompanyId || loading) return;
    setLoading(true);
    setSuccess(false);
    audio.playBeep(440, 0.1);

    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/judge/score`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          company_id: selectedCompanyId,
          innovation,
          feasibility,
          scalability,
          presentation,
          strategy
        })
      });
      if (res.ok) {
        audio.playSuccess();
        setSuccess(true);
        // Refresh companies score averages
        fetchCompanies();
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const total = innovation + feasibility + scalability + presentation + strategy;

  // Render lobby if phase is not pitching
  if (phase !== "PITCHING") {
    return (
      <div className="relative min-h-screen bg-[#05070D] cyber-grid flex flex-col justify-center items-center p-6">
        <div className="absolute inset-0 scanline pointer-events-none opacity-10" />
        <div className="max-w-md w-full glass-card rounded-lg border border-cyan-500/20 p-8 text-center">
          <span className="w-4 h-4 rounded-full bg-cyan-400 animate-neon-pulse inline-block mb-4" />
          <h2 className="text-2xl font-extrabold text-white uppercase tracking-wider mb-2">JUDGES LOBBY</h2>
          <p className="text-gray-400 font-mono text-sm leading-relaxed mb-6">
            Connecting evaluation matrix...<br />
            Pitch score override opens automatically when the admin initiates the Shark Tank pitching round.
          </p>
          <div className="border border-cyan-500/10 bg-[#081120]/40 p-4 rounded text-xs font-mono text-cyan-400">
            REGISTERED JUDGE: <span className="text-white font-bold">{user?.name || "CONNECTING..."}</span>
          </div>
          <button onClick={() => router.push("/profile")} className="w-full py-2 border border-cyan-500/10 hover:border-cyan-400 rounded text-xs text-cyan-400 font-mono mt-4 cursor-pointer">
            VIEW PROFILE CARD
          </button>
        </div>
      </div>
    );
  }

  const activeCompany = companies.find(c => c.id === selectedCompanyId);

  return (
    <div className="min-h-screen bg-[#05070D] text-gray-100 p-6 font-mono relative">
      <div className="absolute inset-0 scanline pointer-events-none opacity-5" />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-cyan-500/20 pb-6 mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 font-bold uppercase tracking-wider text-sm">
            <Award size={18} /> Shark Tank Pitch Evaluation
          </div>
          <h1 className="text-3xl font-black text-white mt-1 uppercase">Judge Scoring Console</h1>
        </div>

        <button onClick={() => router.push("/profile")} className="glass-card px-4 py-2 rounded border border-cyan-500/15 hover:border-cyan-400 text-xs font-bold uppercase text-cyan-400 hover:text-white cursor-pointer transition-colors">
          Neural Profile
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column 1: Startups Roster */}
        <div className="lg:col-span-1 glass-card rounded-lg border border-cyan-500/20 p-6 h-fit">
          <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <UserCheck size={16} className="text-cyan-400" /> Startups Pitching ({companies.length})
          </h2>

          <div className="space-y-3 font-mono">
            {companies.map((c) => {
              const isSelected = selectedCompanyId === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => { setSelectedCompanyId(c.id); setSuccess(false); audio.playBeep(500, 0.05); }}
                  className={`w-full p-4 rounded border text-left flex justify-between items-center transition-all cursor-pointer ${isSelected ? "bg-cyan-500/15 border-cyan-400 text-white font-bold" : "bg-[#081120]/40 border-cyan-500/10 text-gray-400 hover:border-cyan-500/30"}`}
                >
                  <div>
                    <div className="text-sm font-extrabold uppercase">{c.name}</div>
                    <div className="text-[9px] opacity-75 mt-0.5">{c.ceo} • CEO</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-cyan-400 font-extrabold">{c.pitch || 0}/10</div>
                    <div className="text-[8px] text-gray-500 uppercase mt-0.5">AVG SCORE</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 2 & 3: Score sliders input */}
        <div className="lg:col-span-2 space-y-8">
          <div className="glass-card rounded-lg border border-cyan-500/20 p-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-cyan-400" />
            
            <div className="flex justify-between items-start border-b border-cyan-500/10 pb-4 mb-6">
              <div>
                <span className="text-[9px] text-cyan-400 font-bold uppercase tracking-widest">EVALUATING COMPANY</span>
                <h2 className="text-2xl font-black text-white uppercase mt-1 tracking-wide">{activeCompany?.name}</h2>
                <p className="text-xs text-gray-400 italic mt-0.5">{activeCompany?.tagline}</p>
              </div>

              <div className="bg-[#081120]/60 border border-cyan-500/20 rounded px-6 py-2.5 text-center min-w-32">
                <span className="text-[9px] text-gray-500">ACCUMULATING TOTAL</span>
                <div className="text-3xl font-black text-yellow-500 mt-0.5">{total} / 50</div>
              </div>
            </div>

            {success && (
              <div className="p-4 rounded border bg-green-950/40 border-green-500/40 text-green-400 text-sm font-mono mb-6 flex items-center gap-2 animate-pulse">
                <Check size={16} /> Pitch scores transmitted successfully to system records.
              </div>
            )}

            <form onSubmit={handleSubmitScore} className="space-y-6">
              {[
                { label: "01. Innovation & Tech", val: innovation, setter: setInnovation, desc: "Originality and deployment viability of the startup idea." },
                { label: "02. Business Model", val: feasibility, setter: setFeasibility, desc: "Monetization clarity, unit economics, and cash burn safety." },
                { label: "03. Market & Scalability", val: scalability, setter: setScalability, desc: "Market size reach, target demographics, and scalability." },
                { label: "04. Presentation & Pitch", val: presentation, setter: setPresentation, desc: "Delivery effectiveness, slides quality, and Q&A handling." },
                { label: "05. Team Strategy", val: strategy, setter: setStrategy, desc: "Asset allocation, resource leverage, and execution logic." },
              ].map((sliderInfo) => (
                <div key={sliderInfo.label} className="space-y-2 border-b border-cyan-500/5 pb-4 last:border-0 last:pb-0">
                  <div className="flex justify-between font-mono text-sm">
                    <div>
                      <span className="text-white font-bold">{sliderInfo.label}</span>
                      <p className="text-[10px] text-gray-500 font-sans mt-0.5">{sliderInfo.desc}</p>
                    </div>
                    <span className="text-cyan-400 font-bold text-base flex items-center gap-1">
                      {sliderInfo.val} <Star size={12} fill="currentColor" />
                    </span>
                  </div>
                  
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={sliderInfo.val}
                    onChange={e => handleSliderChange(sliderInfo.setter, parseInt(e.target.value))}
                    className="w-full h-1.5 bg-[#081120] rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>
              ))}

              <button
                type="submit"
                disabled={loading || !selectedCompanyId}
                className="w-full py-4 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-sm uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2 transition-all"
                style={{ boxShadow: "0 0 20px rgba(0, 229, 255, 0.3)" }}
              >
                {loading ? "TRANSMITTING..." : "TRANSMIT SCORE CARD"} <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
