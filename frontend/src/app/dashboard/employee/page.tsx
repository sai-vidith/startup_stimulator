"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/useGameStore";
import audio from "@/lib/audio";
import { Shield, Sparkles, DollarSign, Users, Box, Zap, Landmark } from "lucide-react";

export default function EmployeeDashboard() {
  const router = useRouter();
  const { 
    token, 
    user, 
    phase, 
    company, 
    fetchMe, 
    fetchMyCompany, 
    initSocket 
  } = useGameStore();

  useEffect(() => {
    if (!token) {
      router.push("/auth");
      return;
    }
    fetchMe();
    initSocket();
    
    // Core loop to update company details if hired
    const interval = setInterval(() => {
      if (user?.hired) {
        fetchMyCompany();
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [token, user?.hired]);

  const handleBack = () => {
    audio.playBeep(500, 0.05);
    router.push("/profile");
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#05070D] flex items-center justify-center font-mono text-cyan-400">
        LOADING CONSOLE...
      </div>
    );
  }

  // If not hired, display waiting room + skills
  if (!user.hired) {
    return (
      <div className="min-h-screen bg-[#05070D] cyber-grid flex flex-col justify-center items-center p-6">
        <div className="absolute inset-0 scanline pointer-events-none opacity-10" />

        <div className="max-w-xl w-full glass-card border border-cyan-500/20 rounded-lg p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
          
          <span className="w-3.5 h-3.5 rounded-full bg-cyan-400 animate-neon-pulse inline-block mb-4" />
          <h2 className="text-2xl font-extrabold text-white tracking-widest uppercase mb-1">RECRUITMENT POOL</h2>
          <p className="text-cyan-400 font-mono text-xs uppercase tracking-wider mb-6">Status: Waiting for Offers</p>
          
          <p className="text-gray-400 font-mono text-sm mb-6 leading-relaxed">
            Your credentials have been uploaded to the hiring marketplace. CEOs will browse your skill matrix to fill open developer roles.
          </p>

          <div className="border border-cyan-500/10 bg-[#081120]/40 p-4 rounded text-left text-xs font-mono space-y-2 mb-6">
            <div className="flex justify-between">
              <span className="text-gray-500">AGENT NAME:</span>
              <span className="text-white font-bold uppercase">{user.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">SALARY MATRIX:</span>
              <span className="text-yellow-500 font-bold">
                {user.tier === "JUNIOR" ? "100 VC" : (user.tier === "SENIOR" ? "150 VC" : "200 VC")}
              </span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleBack}
              className="flex-grow py-2.5 border border-cyan-500/20 hover:border-cyan-400 rounded font-mono text-xs text-cyan-400 hover:text-white cursor-pointer transition-colors"
            >
              NEURAL MATRIX
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Hired Employee Dashboard View
  return (
    <div className="min-h-screen bg-[#05070D] text-gray-100 p-6 font-mono relative">
      <div className="absolute inset-0 scanline pointer-events-none opacity-5" />

      {/* Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center border-b border-cyan-500/20 pb-6 mb-8 gap-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-extrabold text-white uppercase tracking-wide">
              {company?.name || "CO-DEVELOPER CONSOLE"}
            </h1>
            <span className="text-[10px] bg-green-500/20 border border-green-500/30 text-green-400 px-2 py-0.5 rounded font-bold uppercase">HIRED</span>
          </div>
          <p className="text-gray-400 text-xs italic mt-0.5">{company?.tagline}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 w-full xl:w-auto">
          <div className="glass-card px-4 py-2.5 rounded border border-cyan-500/10 text-center min-w-36">
            <div className="text-[9px] text-gray-500 uppercase tracking-widest">STARTUP VALUATION</div>
            <div className="text-lg font-black text-cyan-400 mt-1">{company?.valuation || 1000} VC</div>
          </div>
          <div className="glass-card px-4 py-2.5 rounded border border-cyan-500/10 text-center min-w-36">
            <div className="text-[9px] text-gray-500 uppercase tracking-widest">CONTRACT SALARY</div>
            <div className="text-lg font-bold text-yellow-500 mt-1 flex items-center justify-center gap-0.5">
              <DollarSign size={16} /> {user.tier === "JUNIOR" ? 100 : (user.tier === "SENIOR" ? 150 : 200)}
            </div>
          </div>
          <button onClick={handleBack} className="glass-card px-4 py-2.5 rounded border border-cyan-500/10 hover:border-cyan-400 text-center text-xs font-bold uppercase text-cyan-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors">
            Profile Card
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Teammates List */}
        <div className="lg:col-span-1 glass-card rounded-lg border border-cyan-500/20 p-6 h-fit">
          <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <Users size={16} className="text-cyan-400" /> Active Teammates ({company?.team ? company.team.length : 0})
          </h2>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {company?.team?.map((m: any) => (
              <div key={m.id} className="border border-cyan-500/5 bg-[#081120]/30 rounded p-3 text-xs flex justify-between items-center">
                <div>
                  <div className="text-white font-bold">{m.name}</div>
                  <div className="text-[9px] text-gray-500 uppercase mt-0.5">{m.tier} • {m.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Owned Resources / Infrastructure list */}
        <div className="lg:col-span-1 glass-card rounded-lg border border-cyan-500/20 p-6 h-fit">
          <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <Box size={16} className="text-cyan-400" /> Infrastructure Assets
          </h2>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {company?.resources && company.resources.length === 0 ? (
              <div className="text-center text-xs text-gray-500 py-10 uppercase">No assets owned.</div>
            ) : (
              company?.resources?.map((r: any) => (
                <div key={r.id} className="border border-cyan-500/5 bg-[#081120]/30 rounded p-3 text-xs flex justify-between items-center">
                  <div>
                    <div className="text-white font-bold uppercase">{r.name}</div>
                    <div className="text-[9px] text-gray-500 uppercase mt-0.5">{r.category}</div>
                  </div>
                  <span className="text-[9px] bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded text-green-400 font-bold uppercase">
                    +{r.effect_amount} {r.effect_type}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Dynamic Valuation Metrics breakdown */}
        <div className="lg:col-span-1 glass-card rounded-lg border border-cyan-500/20 p-6 h-fit space-y-6">
          <div>
            <h2 className="text-md font-bold text-white uppercase tracking-wider mb-1 flex items-center gap-2">
              <Landmark size={16} className="text-cyan-400" /> Economic Breakdown
            </h2>
            <p className="text-[9px] text-gray-500 uppercase">Valuation parameters sync matrix</p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-cyan-500/5 pb-2">
              <span className="text-gray-400">Total Coins (Liquid cash)</span>
              <span className="text-yellow-500 font-bold">{company?.coins || 0} VC</span>
            </div>
            <div className="flex justify-between items-center border-b border-cyan-500/5 pb-2">
              <span className="text-gray-400">Asset Book Value</span>
              <span className="text-white font-bold">
                {company?.resources ? company.resources.reduce((acc: number, cur: any) => acc + cur.value, 0) : 0} VC
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-cyan-500/5 pb-2">
              <span className="text-gray-400">Technical Bonus (×10)</span>
              <span className="text-cyan-400 font-bold">+{company?.technical_score * 10}</span>
            </div>
            <div className="flex justify-between items-center border-b border-cyan-500/5 pb-2">
              <span className="text-gray-400">Market Reach (×10)</span>
              <span className="text-cyan-400 font-bold">+{company?.market_score * 10}</span>
            </div>
            <div className="flex justify-between items-center border-b border-cyan-500/5 pb-2">
              <span className="text-gray-400">Innovation Score (×10)</span>
              <span className="text-cyan-400 font-bold">+{company?.innovation_score * 10}</span>
            </div>
            <div className="flex justify-between items-center pb-2">
              <span className="text-gray-400">Pitch Rating (×20)</span>
              <span className="text-cyan-400 font-bold">+{company?.pitch_score * 20}</span>
            </div>
            
            <div className="bg-[#081120]/40 p-4 rounded text-center border border-cyan-500/10 text-cyan-400 font-extrabold text-sm uppercase">
              Valuation: {company?.valuation || 1000} VC
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
