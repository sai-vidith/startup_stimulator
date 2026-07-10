"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/useGameStore";
import audio from "@/lib/audio";
import { Award, Clock, ArrowRight, ShieldCheck } from "lucide-react";

export default function QuizPage() {
  const router = useRouter();
  const { 
    token, 
    user, 
    phase, 
    phaseEndTime, 
    fetchMe, 
    initSocket 
  } = useGameStore();

  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Time remaining calculator
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    if (!token) {
      router.push("/auth");
      return;
    }
    fetchMe();
    initSocket();
  }, [token]);

  // Load questions and quiz leaderboard
  useEffect(() => {
    if (phase === "QUIZ") {
      fetchQuestions();
      fetchQuizLeaderboard();
      const interval = setInterval(fetchQuizLeaderboard, 4000);
      return () => clearInterval(interval);
    }
  }, [phase]);

  // Check role transition when phase advances to HIRING
  useEffect(() => {
    if (phase !== "REGISTRATION" && phase !== "QUIZ" && user) {
      // If user has role CEO, push to CEO dashboard
      if (user.role === "CEO") {
        audio.playSuccess();
      }
    }
  }, [phase, user]);

  // Phase Timer Countdown Loop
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

  const fetchQuestions = async () => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/quiz/questions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setQuestions(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchQuizLeaderboard = async () => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/quiz/leaderboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectOption = (qId: string, option: string) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [qId]: option }));
    audio.playBeep(600, 0.04);
  };

  const handleSubmit = async () => {
    if (submitted || loading) return;
    setLoading(true);
    audio.playBeep(440, 0.1);
    
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/quiz/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ answers })
      });
      if (res.ok) {
        const data = await res.json();
        setScore(data.score);
        setSubmitted(true);
        audio.playSuccess();
        fetchQuizLeaderboard();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Render registration lobby if quiz has not started
  if (phase === "REGISTRATION") {
    return (
      <div className="relative min-h-screen bg-[#05070D] cyber-grid flex flex-col justify-center items-center p-6">
        <div className="absolute inset-0 scanline pointer-events-none opacity-10" />
        <div className="max-w-md w-full glass-card rounded-lg border border-cyan-500/20 p-8 text-center">
          <span className="w-4 h-4 rounded-full bg-cyan-400 animate-neon-pulse inline-block mb-4" />
          <h2 className="text-2xl font-extrabold text-white uppercase tracking-wider mb-2">RUNWAY LOBBY</h2>
          <p className="text-gray-400 font-mono text-sm leading-relaxed mb-6">
            Connecting to core simulator...<br />
            Waiting for event host to open the CEO selection quiz.
          </p>
          <div className="border border-cyan-500/10 bg-[#081120]/40 p-4 rounded text-xs font-mono text-cyan-400">
            REGISTERED NAME: <span className="text-white font-bold">{user?.name || "CONNECTING..."}</span>
          </div>
        </div>
      </div>
    );
  }

  // Render promotion page if phase is HIRING or beyond
  if (phase !== "REGISTRATION" && phase !== "QUIZ") {
    const isCEO = user?.role === "CEO";
    return (
      <div className="relative min-h-screen bg-[#05070D] cyber-grid flex items-center justify-center p-6">
        <div className="absolute inset-0 scanline pointer-events-none opacity-10" />
        
        {isCEO ? (
          <div className="max-w-xl w-full border-2 border-yellow-500 rounded-lg bg-slate-950 p-8 text-center relative overflow-hidden" style={{ boxShadow: "0 0 35px rgba(245, 179, 1, 0.4)" }}>
            {/* Border glow */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-yellow-500 to-transparent" />
            <Award className="text-yellow-500 mx-auto mb-4 animate-bounce" size={48} />
            <h2 className="text-3xl font-extrabold text-white tracking-widest uppercase mb-2">PROMOTED TO CEO</h2>
            <p className="text-yellow-500 font-mono text-sm uppercase tracking-wider mb-6">
              CONGRATULATIONS. YOU ARE NOW A FOUNDER.
            </p>
            <p className="text-gray-400 font-mono text-sm mb-8 leading-relaxed">
              Your test score qualified you to build one of the 6 core companies in the Runway ecosystem. Configure your company name, logo, and recruit your developer team now.
            </p>
            <button
              onClick={() => { audio.playSuccess(); router.push("/dashboard/ceo"); }}
              className="px-8 py-3 rounded bg-yellow-500 hover:bg-yellow-400 text-black font-extrabold tracking-wider transition-all duration-300 flex items-center justify-center gap-2 w-full cursor-pointer"
            >
              CREATE STARTUP <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <div className="max-w-xl w-full border border-cyan-500/30 rounded-lg bg-slate-950 p-8 text-center">
            <ShieldCheck className="text-cyan-400 mx-auto mb-4" size={48} />
            <h2 className="text-2xl font-extrabold text-white tracking-widest uppercase mb-2">EMPLOYEE REGISTRY</h2>
            <p className="text-cyan-400 font-mono text-sm uppercase tracking-wider mb-6">
              READY FOR HIRE
            </p>
            <p className="text-gray-400 font-mono text-sm mb-8 leading-relaxed">
              You are officially registered on the talent marketplace. Wait for CEOs to send you employment offers. Accepting a contract starts your salary flow (Junior: 100, Senior: 150, Expert: 200 VC).
            </p>
            <button
              onClick={() => { audio.playBeep(440, 0.05); router.push("/dashboard/employee"); }}
              className="px-8 py-3 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold tracking-wider transition-all duration-300 flex items-center justify-center gap-2 w-full cursor-pointer"
            >
              ENTER MARKETPLACE <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Active Quiz Phase View
  return (
    <div className="relative min-h-screen bg-[#05070D] cyber-grid max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row gap-8">
      <div className="absolute inset-0 scanline pointer-events-none opacity-10" />

      {/* Main Quiz Area */}
      <div className="flex-grow md:w-3/5 space-y-6">
        <div className="glass-card rounded-lg border border-cyan-500/20 p-6 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-extrabold text-white uppercase tracking-wider">CEO Selection round</h2>
            <p className="text-xs font-mono text-gray-400 mt-1">Answer correctly to secure your seed founder ticket.</p>
          </div>
          
          {/* Active Timer Display */}
          <div className="flex items-center gap-3 border border-red-500/20 bg-red-950/20 px-4 py-2 rounded text-red-500 font-mono">
            <Clock size={16} className="animate-pulse" />
            <span className="text-lg font-bold">{formatTime(timeLeft)}</span>
          </div>
        </div>

        {/* Questions Panel */}
        <div className="space-y-6">
          {questions.map((q, idx) => (
            <div key={q.id} className="glass-card rounded-lg border border-cyan-500/10 p-6 relative">
              <div className="absolute top-4 right-4 text-xs font-mono text-cyan-400">Q{idx + 1}/5</div>
              <p className="text-white font-semibold text-lg mb-4">{q.question}</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {q.options.map((opt: string, optIdx: number) => {
                  const letter = String.fromCharCode(65 + optIdx);
                  const isSelected = answers[q.id] === letter;
                  return (
                    <button
                      key={optIdx}
                      onClick={() => handleSelectOption(q.id, letter)}
                      disabled={submitted}
                      className={`p-3 rounded border text-left font-mono text-sm transition-all cursor-pointer ${isSelected ? "bg-cyan-500/20 border-cyan-400 text-cyan-400" : "bg-[#081120]/40 border-cyan-500/10 text-gray-300 hover:border-cyan-500/30"}`}
                    >
                      <span className="font-bold mr-2 text-cyan-400">{letter}.</span> {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Submit */}
        {!submitted ? (
          <button
            onClick={handleSubmit}
            disabled={loading || Object.keys(answers).length < questions.length}
            className="w-full py-4 rounded bg-cyan-500 hover:bg-cyan-400 disabled:bg-gray-800 disabled:text-gray-500 text-black font-extrabold tracking-wider transition-all duration-300 cursor-pointer uppercase"
            style={{ boxShadow: Object.keys(answers).length === questions.length ? "0 0 20px rgba(0, 229, 255, 0.4)" : "none" }}
          >
            {loading ? "SUBMITTING ANSWERS..." : "TRANSMIT SUBMISSION"}
          </button>
        ) : (
          <div className="glass-card rounded-lg border border-green-500/30 p-6 text-center">
            <h3 className="text-xl font-bold text-green-400 mb-2">SUBMISSION VERIFIED</h3>
            <p className="text-sm font-mono text-gray-400">
              Your Score: <span className="text-white font-extrabold">{score} Points</span>. Wait for the round timer to expire or host to declare results.
            </p>
          </div>
        )}
      </div>

      {/* Realtime Quiz Leaderboard Sidebar */}
      <div className="w-full md:w-2/5 glass-card rounded-lg border border-cyan-500/20 p-6 h-fit space-y-6">
        <div>
          <h3 className="text-lg font-extrabold text-white uppercase tracking-wider">Live Qualifiers</h3>
          <p className="text-xs font-mono text-gray-400 mt-1">Real-time leaderboard of quiz submissions.</p>
        </div>

        <div className="space-y-3 font-mono">
          {leaderboard.length === 0 ? (
            <div className="text-center text-xs text-gray-500 py-10">NO SUBMISSIONS YET</div>
          ) : (
            leaderboard.map((item, idx) => (
              <div 
                key={item.id} 
                className={`flex justify-between items-center p-3 rounded border text-sm ${idx < 6 ? "bg-yellow-500/5 border-yellow-500/20 text-yellow-400" : "bg-[#081120]/40 border-cyan-500/10 text-gray-400"}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold ${idx < 6 ? "text-yellow-500" : "text-cyan-500"}`}>
                    #{(idx + 1).toString().padStart(2, "0")}
                  </span>
                  <span className="text-white font-semibold">{item.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-extrabold">{item.score} PTS</span>
                  {idx < 6 && <span className="text-[10px] bg-yellow-500/20 border border-yellow-500/30 px-1 rounded text-yellow-500 font-bold uppercase">CEO</span>}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
