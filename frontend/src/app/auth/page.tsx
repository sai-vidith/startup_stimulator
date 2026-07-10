"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/useGameStore";
import audio from "@/lib/audio";
import { Lock, Mail, User, Shield, Sliders, ChevronRight } from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const { setToken, fetchMe } = useGameStore();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  
  // Registration Skills
  const [skills, setSkills] = useState({
    "AI/ML": 3,
    "Backend": 3,
    "Frontend": 3,
    "UI/UX": 3,
    "Finance": 3,
    "Marketing": 3,
    "Public Speaking": 3,
  });

  const [tier, setTier] = useState("JUNIOR");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError("");
    audio.playBeep(500, 0.05);
  };

  const handleSkillChange = (name: string, value: number) => {
    setSkills(prev => ({ ...prev, [name]: value }));
    audio.playBeep(700, 0.02);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    audio.playBeep(440, 0.1);

    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    try {
      if (isLogin) {
        // Login Flow
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Login failed.");

        setToken(data.access_token);
        
        // Fetch current user & redirect
        const user = await fetchMe();
        audio.playSuccess();
        
        if (user.role === "ADMIN") {
          router.push("/dashboard/admin");
        } else if (user.role === "JUDGE") {
          router.push("/dashboard/judge");
        } else if (user.role === "CEO") {
          router.push("/dashboard/ceo");
        } else {
          router.push("/quiz");
        }
      } else {
        // Register Flow
        const res = await fetch(`${API_BASE}/api/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, skills, tier }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Registration failed.");

        audio.playSuccess();
        setIsLogin(true);
        setError("Account created. Please log in.");
      }
    } catch (err: any) {
      audio.playBeep(250, 0.25); // low error buzz
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#05070D] cyber-grid flex items-center justify-center p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-10" />
      <div className="absolute top-10 left-10 flex items-center gap-3">
        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-neon-pulse" />
        <div className="font-mono text-xs tracking-widest text-cyan-400 font-bold uppercase">
          Runway Authentication Node
        </div>
      </div>

      <div className="w-full max-w-lg glass-card rounded-lg border border-cyan-500/30 p-8 shadow-2xl relative overflow-hidden">
        {/* Border Glow Line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
        
        <h2 className="text-3xl font-extrabold text-white text-center tracking-wide uppercase mb-8">
          {isLogin ? "System Login" : "Agent Registration"}
        </h2>

        {error && (
          <div className={`p-4 rounded border text-sm font-mono mb-6 ${error.includes("created") ? "bg-green-950/40 border-green-500/40 text-green-400" : "bg-red-950/40 border-red-500/40 text-red-400"}`}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {!isLogin && (
            <div>
              <label className="block text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">Agent Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 text-cyan-500/50" size={18} />
                <input
                  type="text"
                  required
                  placeholder="John Doe"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-[#081120]/60 border border-cyan-500/20 focus:border-cyan-400 text-white pl-10 pr-4 py-2.5 rounded outline-none font-sans text-sm transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">Secure Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-cyan-500/50" size={18} />
              <input
                type="email"
                required
                placeholder="agent@runway.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-[#081120]/60 border border-cyan-500/20 focus:border-cyan-400 text-white pl-10 pr-4 py-2.5 rounded outline-none font-sans text-sm transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">Passcode</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-cyan-500/50" size={18} />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-[#081120]/60 border border-cyan-500/20 focus:border-cyan-400 text-white pl-10 pr-4 py-2.5 rounded outline-none font-sans text-sm transition-all"
              />
            </div>
          </div>

          {/* Registration Skill Sliders & Tier Selection */}
          {!isLogin && (
            <div className="space-y-4 border-t border-cyan-500/10 pt-4">
              <label className="block text-xs font-mono text-cyber-gold uppercase tracking-wider">Configure Skill Matrix</label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(skills).map(([skillName, rating]) => (
                  <div key={skillName} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-gray-400">{skillName}</span>
                      <span className="text-cyan-400">{rating} ★</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={rating}
                      onChange={e => handleSkillChange(skillName, parseInt(e.target.value))}
                      className="w-full h-1 bg-[#081120] rounded-lg appearance-none cursor-pointer accent-cyan-400"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-mono text-cyber-gold uppercase tracking-wider mb-2">Salary Expectation Tier</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: "JUNIOR", label: "Junior (100 VC)", desc: "Fresh Dev" },
                    { value: "SENIOR", label: "Senior (150 VC)", desc: "Exp Engineer" },
                    { value: "EXPERT", label: "Expert (200 VC)", desc: "Lead Strategist" }
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => { setTier(item.value); audio.playBeep(650, 0.03); }}
                      className={`p-2.5 rounded border text-center font-mono transition-all cursor-pointer ${tier === item.value ? "bg-cyan-500/20 border-cyan-400 text-cyan-400" : "bg-[#081120]/40 border-cyan-500/10 text-gray-500 hover:border-cyan-500/30"}`}
                    >
                      <div className="text-xs font-bold">{item.label}</div>
                      <div className="text-[9px] mt-0.5 opacity-60">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold tracking-wider transition-all duration-300 flex items-center justify-center gap-2 group cursor-pointer"
            style={{ boxShadow: "0 0 15px rgba(0, 229, 255, 0.3)" }}
          >
            {loading ? "PROCESSING..." : isLogin ? "INITIATE SESSION" : "REGISTER AGENT"}
            <ChevronRight size={16} className="transform group-hover:translate-x-1 transition-transform" />
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={toggleMode}
            className="text-xs font-mono text-gray-400 hover:text-cyan-400 transition-colors cursor-pointer"
          >
            {isLogin ? "NEED ACCESS? REQUEST NEW REGISTRATION" : "ALREADY REGISTERED? PROCEED TO SIGN IN"}
          </button>
        </div>
      </div>
    </div>
  );
}
