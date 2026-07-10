"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/useGameStore";
import audio from "@/lib/audio";
import RadarChart from "@/components/RadarChart";
import { Shield, Sparkles, LogOut, ArrowLeft, Mail, Award, DollarSign } from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const { token, user, fetchMe, setToken } = useGameStore();

  useEffect(() => {
    if (!token) {
      router.push("/auth");
      return;
    }
    fetchMe();
  }, [token]);

  const handleLogout = () => {
    audio.playBeep(300, 0.1);
    setToken(null);
    router.push("/auth");
  };

  const handleBack = () => {
    audio.playBeep(500, 0.05);
    if (user?.role === "ADMIN") {
      router.push("/dashboard/admin");
    } else if (user?.role === "JUDGE") {
      router.push("/dashboard/judge");
    } else if (user?.role === "CEO") {
      router.push("/dashboard/ceo");
    } else {
      router.push("/dashboard/employee");
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#05070D] flex items-center justify-center font-mono text-cyan-400">
        LOADING AGENT DATA...
      </div>
    );
  }

  const salary = user.tier === "JUNIOR" ? 100 : user.tier === "SENIOR" ? 150 : 200;

  return (
    <div className="relative min-h-screen bg-[#05070D] cyber-grid flex flex-col justify-center items-center p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-10" />

      {/* Back Button */}
      <button
        onClick={handleBack}
        className="absolute top-6 left-6 px-4 py-2 border border-cyan-500/20 rounded font-mono text-xs text-cyan-400 hover:border-cyan-400 hover:text-white flex items-center gap-2 cursor-pointer transition-colors"
      >
        <ArrowLeft size={14} /> BACK TO CONSOLE
      </button>

      {/* Esports Player Card Layout */}
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 glass-card rounded-lg border border-cyan-500/20 p-8 shadow-2xl relative overflow-hidden">
        {/* Glow Radial */}
        <div className="absolute -top-1/4 -left-1/4 w-[350px] h-[350px] radial-glow-cyan pointer-events-none" />

        {/* Left Column: Player Info Card */}
        <div className="flex flex-col justify-between space-y-6 relative z-10 border-b md:border-b-0 md:border-r border-cyan-500/10 pb-6 md:pb-0 md:pr-8">
          <div>
            <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs uppercase tracking-widest mb-3">
              <Shield size={14} /> Agent Profile Card
            </div>

            <h1 className="text-3xl font-extrabold text-white tracking-wide uppercase">
              {user.name}
            </h1>
            
            <div className="flex items-center gap-1.5 text-sm text-gray-400 font-mono mt-1">
              <Mail size={14} /> {user.email}
            </div>

            <div className="mt-6 space-y-3 font-mono">
              <div className="flex justify-between items-center bg-[#081120]/40 border border-cyan-500/10 p-3 rounded">
                <span className="text-gray-400 text-xs uppercase">Role Classification</span>
                <span className="text-cyan-400 font-bold uppercase">{user.role}</span>
              </div>
              <div className="flex justify-between items-center bg-[#081120]/40 border border-cyan-500/10 p-3 rounded">
                <span className="text-gray-400 text-xs uppercase">Experience Level</span>
                <span className="text-white font-bold">{user.tier} TIER</span>
              </div>
              <div className="flex justify-between items-center bg-[#081120]/40 border border-cyan-500/10 p-3 rounded">
                <span className="text-gray-400 text-xs uppercase">Salary Expectation</span>
                <span className="text-yellow-500 font-bold flex items-center gap-0.5">
                  <DollarSign size={13} /> {salary} VC
                </span>
              </div>
              <div className="flex justify-between items-center bg-[#081120]/40 border border-cyan-500/10 p-3 rounded">
                <span className="text-gray-400 text-xs uppercase">Employment Status</span>
                <span className={user.hired ? "text-green-400 font-bold" : "text-amber-400 font-bold"}>
                  {user.hired ? "CONTRACT ACTIVE" : "AVAILABLE FOR HIRE"}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full py-2.5 border border-red-500/20 hover:bg-red-950/20 rounded font-mono text-xs text-red-500 hover:text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <LogOut size={14} /> TERMINATE SESSION
          </button>
        </div>

        {/* Right Column: Skill Matrix Radar Visual */}
        <div className="flex flex-col items-center justify-center relative z-10">
          <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs uppercase tracking-widest mb-2">
            <Sparkles size={14} /> Neural Skill Matrix
          </div>
          <RadarChart skills={user.skills || {}} size={280} />
          <div className="mt-2 text-[10px] font-mono text-gray-500 text-center uppercase tracking-wider">
            Heuristic aggregation • Runway System Grid
          </div>
        </div>
      </div>
    </div>
  );
}
