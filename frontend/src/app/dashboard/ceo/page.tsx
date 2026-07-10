"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/useGameStore";
import audio from "@/lib/audio";
import { 
  DollarSign, TrendingUp, Users, Box, Zap, Sparkles, Send, 
  Check, X, Award, Gavel, Handshake, Info, Shield
} from "lucide-react";

// Pre-defined 20 stylized startup logos (SVG paths or names)
const LOGO_PRESETS = [
  { id: "rocket", char: "🚀", color: "bg-red-500/20 text-red-400 border-red-500/30" },
  { id: "chip", char: "⚡", color: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
  { id: "brain", char: "🧠", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  { id: "cloud", char: "☁️", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  { id: "gear", char: "⚙️", color: "bg-gray-500/20 text-gray-400 border-gray-500/30" },
  { id: "leaf", char: "🌱", color: "bg-green-500/20 text-green-400 border-green-500/30" },
  { id: "target", char: "🎯", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  { id: "globe", char: "🌐", color: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30" },
  { id: "anchor", char: "⚓", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  { id: "shield", char: "🛡️", color: "bg-rose-500/20 text-rose-400 border-rose-500/30" },
  { id: "atom", char: "⚛️", color: "bg-sky-500/20 text-sky-400 border-sky-500/30" },
  { id: "diamond", char: "💎", color: "bg-teal-500/20 text-teal-400 border-teal-500/30" },
  { id: "fire", char: "🔥", color: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
  { id: "cube", char: "📦", color: "bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30" },
  { id: "chart", char: "📈", color: "bg-lime-500/20 text-lime-400 border-lime-500/30" },
  { id: "key", char: "🔑", color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
  { id: "umbrella", char: "☔", color: "bg-pink-500/20 text-pink-400 border-pink-500/30" },
  { id: "magnet", char: "🧲", color: "bg-violet-500/20 text-violet-400 border-violet-500/30" },
  { id: "crown", char: "👑", color: "bg-amber-600/20 text-amber-500 border-amber-600/30" },
  { id: "micro", char: "🔬", color: "bg-cyan-600/20 text-cyan-500 border-cyan-600/30" },
];

export default function CEODashboard() {
  const router = useRouter();
  const { 
    token, 
    user, 
    phase, 
    isFrozen, 
    company, 
    availableEmployees, 
    activeAuction, 
    incomingTradeOffers,
    fetchMe, 
    fetchMyCompany, 
    fetchEmployees, 
    fetchActiveAuction, 
    fetchIncomingTrades,
    initSocket 
  } = useGameStore();

  // Company creation form state
  const [compName, setCompName] = useState("");
  const [compTagline, setCompTagline] = useState("");
  const [compLogo, setCompLogo] = useState("rocket");
  const [compIndustry, setCompIndustry] = useState("Artificial Intelligence");

  // Bid / Auction state
  const [bidAmount, setBidAmount] = useState<number>(0);

  // Trade submission form state
  const [tradeReceiver, setTradeReceiver] = useState<number>(1);
  const [tradeCoinsOffer, setTradeCoinsOffer] = useState<number>(0);
  const [tradeCoinsRequest, setTradeCoinsRequest] = useState<number>(0);
  const [tradeGiveRes, setTradeGiveRes] = useState<number[]>([]);
  const [tradeTakeRes, setTradeTakeRes] = useState<number[]>([]);
  const [allCompanies, setAllCompanies] = useState<any[]>([]);

  useEffect(() => {
    if (!token) {
      router.push("/auth");
      return;
    }
    fetchMe().then(u => {
      if (u && u.role !== "CEO") {
        router.push("/auth");
      }
    });
    initSocket();
    
    // Core loops for phase-dependent listings
    fetchMyCompany();
    fetchEmployees();
    fetchActiveAuction();
    fetchIncomingTrades();
    fetchAllCompanies();

    const loop = setInterval(() => {
      fetchActiveAuction();
      fetchIncomingTrades();
      fetchMyCompany();
    }, 4000);
    return () => clearInterval(loop);
  }, [token]);

  // Adjust pre-filled bids
  useEffect(() => {
    if (activeAuction) {
      const minBid = activeAuction.current_bid > 0 ? activeAuction.current_bid + 20 : activeAuction.base_price;
      setBidAmount(minBid);
    }
  }, [activeAuction]);

  const fetchAllCompanies = async () => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/live/leaderboard`);
      if (res.ok) {
        const data = await res.json();
        setAllCompanies(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compName || !compTagline) return;
    audio.playBeep(440, 0.08);

    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/company/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: compName, tagline: compTagline, logo_id: compLogo })
      });
      if (res.ok) {
        audio.playSuccess();
        fetchMe();
        fetchMyCompany();
        fetchAllCompanies();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleHireEmployee = async (id: number) => {
    audio.playBeep(440, 0.05);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/marketplace/hire/${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        audio.playBeep(250, 0.2);
        alert(data.detail || "Hire failed.");
      } else {
        audio.playSuccess();
        fetchMyCompany();
        fetchEmployees();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePlaceBid = async () => {
    if (!activeAuction) return;
    audio.playBeep(440, 0.05);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/auction/bid`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ bid_amount: bidAmount })
      });
      const data = await res.json();
      if (!res.ok) {
        audio.playBeep(250, 0.2);
        alert(data.detail || "Bid failed.");
      } else {
        audio.playBeep(880, 0.06);
        fetchActiveAuction();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleProposeTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    audio.playBeep(440, 0.08);
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/trade/offer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          receiver_company_id: tradeReceiver,
          coins_offer: tradeCoinsOffer,
          coins_request: tradeCoinsRequest,
          give_resource_ids: tradeGiveRes,
          take_resource_ids: tradeTakeRes
        })
      });
      const data = await res.json();
      if (!res.ok) {
        audio.playBeep(250, 0.2);
        alert(data.detail || "Trade submission failed.");
      } else {
        audio.playSuccess();
        setTradeCoinsOffer(0);
        setTradeCoinsRequest(0);
        setTradeGiveRes([]);
        setTradeTakeRes([]);
        alert("Trade proposal transmitted.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRespondTrade = async (tradeId: number, accept: boolean) => {
    audio.playBeep(440, 0.08);
    const endpoint = accept ? "accept" : "reject";
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${API_BASE}/api/trade/${endpoint}/${tradeId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        audio.playBeep(250, 0.2);
        alert(data.detail || "Action failed.");
      } else {
        if (accept) audio.playSuccess();
        else audio.playBeep(300, 0.25);
        fetchIncomingTrades();
        fetchMyCompany();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleSelectGive = (id: number) => {
    setTradeGiveRes(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleSelectTake = (id: number) => {
    setTradeTakeRes(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // 1. Initial State: Create Company Form
  if (user && !user.company) {
    return (
      <div className="min-h-screen bg-[#05070D] cyber-grid flex items-center justify-center p-6 relative">
        <div className="absolute inset-0 scanline pointer-events-none opacity-10" />
        <div className="w-full max-w-xl glass-card border border-cyan-500/20 rounded-lg p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
          
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-extrabold text-white tracking-widest uppercase">Incubate Startup</h2>
            <button onClick={() => router.push("/profile")} className="text-xs font-mono text-cyan-400 border border-cyan-500/20 hover:border-cyan-400 px-3 py-1 rounded cursor-pointer transition-colors">
              VIEW PROFILE
            </button>
          </div>

          <form onSubmit={handleCreateCompany} className="space-y-6">
            <div>
              <label className="block text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">Company Name</label>
              <input
                type="text"
                required
                placeholder="VentureForge Inc"
                value={compName}
                onChange={e => setCompName(e.target.value)}
                className="w-full bg-[#081120]/60 border border-cyan-500/20 focus:border-cyan-400 text-white px-4 py-2.5 rounded text-sm outline-none font-sans"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">One-Line Tagline</label>
              <input
                type="text"
                required
                placeholder="Synthesizing corporate scale models..."
                value={compTagline}
                onChange={e => setCompTagline(e.target.value)}
                className="w-full bg-[#081120]/60 border border-cyan-500/20 focus:border-cyan-400 text-white px-4 py-2.5 rounded text-sm outline-none font-sans"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">Select Logo Preset</label>
              <div className="grid grid-cols-5 gap-3 max-h-48 overflow-y-auto p-1 border border-cyan-500/10 rounded bg-slate-950/40">
                {LOGO_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { setCompLogo(p.id); audio.playBeep(650, 0.03); }}
                    className={`h-12 w-full rounded border flex items-center justify-center text-lg transition-all cursor-pointer ${compLogo === p.id ? "bg-cyan-500/20 border-cyan-400" : "bg-[#081120]/40 border-cyan-500/10 hover:border-cyan-500/30"}`}
                  >
                    {p.char}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-sm uppercase tracking-wider cursor-pointer transition-all duration-300"
              style={{ boxShadow: "0 0 15px rgba(0, 229, 255, 0.3)" }}
            >
              LAUNCH INCUBATION
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activeLogo = LOGO_PRESETS.find(p => p.id === (company?.logo_id || "rocket"));

  return (
    <div className="min-h-screen bg-[#05070D] text-gray-100 p-6 font-mono relative">
      <div className="absolute inset-0 scanline pointer-events-none opacity-5" />

      {/* Header Panel */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center border-b border-cyan-500/20 pb-6 mb-8 gap-6">
        <div className="flex items-center gap-4">
          <div className={`h-16 w-16 rounded border flex items-center justify-center text-3xl ${activeLogo?.color}`}>
            {activeLogo?.char || "🚀"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold text-white uppercase tracking-wide">{company?.name}</h1>
              <span className="text-[10px] bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 px-2 py-0.5 rounded font-bold uppercase">CEO CONSOLE</span>
            </div>
            <p className="text-gray-400 text-xs italic mt-0.5">{company?.tagline}</p>
          </div>
        </div>

        {/* Company Valuation Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full xl:w-auto">
          <div className="glass-card px-4 py-2.5 rounded border border-cyan-500/10 text-center min-w-40 relative group">
            <div className="absolute top-1.5 right-1.5 text-gray-600 hover:text-cyan-400 cursor-pointer">
              <Info size={12} />
              <div className="absolute hidden group-hover:block bottom-6 right-0 bg-[#081120] border border-cyan-500/30 text-[9px] text-gray-300 w-52 p-2 rounded text-left z-50 leading-relaxed font-mono">
                valuation = coins + resource_value + innov*10 + market*10 + tech*10 + pitch*20
              </div>
            </div>
            <div className="text-[9px] text-gray-500 uppercase tracking-widest">STARTUP VALUATION</div>
            <div className="text-xl font-black text-cyan-400 mt-1">{company?.valuation} VC</div>
          </div>
          <div className="glass-card px-4 py-2.5 rounded border border-cyan-500/10 text-center min-w-40">
            <div className="text-[9px] text-gray-500 uppercase tracking-widest">VC BALANCE</div>
            <div className="text-xl font-bold text-yellow-500 mt-1 flex items-center justify-center gap-0.5">
              <DollarSign size={18} /> {company?.coins}
            </div>
          </div>
          <div className="glass-card px-4 py-2.5 rounded border border-cyan-500/10 text-center min-w-32">
            <div className="text-[9px] text-gray-500 uppercase tracking-widest font-bold">EVENT STATE</div>
            <div className="text-sm font-bold text-white uppercase tracking-widest mt-2">{phase}</div>
          </div>
          <button onClick={() => router.push("/profile")} className="glass-card px-4 py-2.5 rounded border border-cyan-500/10 hover:border-cyan-400 text-center text-xs font-bold uppercase text-cyan-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors">
            Neural Profile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column 1: Team & Owned Resources */}
        <div className="lg:col-span-1 space-y-8">
          {/* Team Members */}
          <div className="glass-card rounded-lg border border-cyan-500/20 p-6">
            <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Users size={16} className="text-cyan-400" /> Hired Developers ({company?.team ? company.team.length : 0})
            </h2>
            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
              {company?.team && company.team.length === 0 ? (
                <div className="text-center text-xs text-gray-500 py-10 uppercase">No hired employees. recruit in hiring phase.</div>
              ) : (
                company?.team?.map((m: any) => (
                  <div key={m.id} className="border border-cyan-500/5 bg-[#081120]/30 rounded p-3 text-xs flex justify-between items-center">
                    <div>
                      <div className="text-white font-bold">{m.name}</div>
                      <div className="text-[9px] text-gray-500 uppercase mt-0.5">{m.tier} • {m.role}</div>
                    </div>
                    <div className="flex gap-1">
                      {Object.entries(m.skills || {}).slice(0, 3).map(([k, v]: any) => (
                        <span key={k} className="text-[8px] bg-cyan-500/10 border border-cyan-500/25 px-1 rounded text-cyan-400">
                          {k.substring(0, 2)}: {v}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Owned Resources Inventory */}
          <div className="glass-card rounded-lg border border-cyan-500/20 p-6">
            <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Box size={16} className="text-cyan-400" /> Infrastructure Assets
            </h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
              {company?.resources && company.resources.length === 0 ? (
                <div className="text-center text-xs text-gray-500 py-10 uppercase">No assets owned. Participate in live auctions.</div>
              ) : (
                company?.resources?.map((r: any) => (
                  <div key={r.id} className="border border-cyan-500/5 bg-[#081120]/30 rounded p-3 text-xs flex justify-between items-center">
                    <div>
                      <div className="text-white font-bold uppercase">{r.name}</div>
                      <div className="text-[9px] text-gray-500 uppercase mt-0.5">{r.category}</div>
                    </div>
                    <span className="text-[10px] bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded text-green-400 font-bold uppercase">
                      +{r.effect_amount} {r.effect_type}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Column 2: Active Phase Operational Screens */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Phase: HIRING */}
          {phase === "HIRING" && (
            <div className="glass-card rounded-lg border border-cyan-500/20 p-6">
              <h2 className="text-md font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                <Users size={16} className="text-cyan-400" /> Recruiting Marketplace
              </h2>
              <p className="text-[10px] text-gray-400 mb-6 uppercase">Fixed hire prices: Junior (100 VC) • Senior (150 VC) • Expert (200 VC)</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-2">
                {availableEmployees.length === 0 ? (
                  <div className="col-span-2 text-center text-xs text-gray-500 py-10">NO UNHIRED CANDIDATES IN MARKET</div>
                ) : (
                  availableEmployees.map((e) => (
                    <div key={e.id} className="border border-cyan-500/10 bg-slate-950/40 p-4 rounded flex flex-col justify-between h-40">
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="text-white font-bold">{e.name}</span>
                          <span className="text-[9px] bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 px-1.5 rounded uppercase font-bold">{e.tier}</span>
                        </div>
                        
                        <div className="flex flex-wrap gap-1 mt-2.5">
                          {Object.entries(e.skills || {}).slice(0, 4).map(([k, v]: any) => (
                            <span key={k} className="text-[8px] border border-cyan-500/10 bg-[#081120]/60 text-gray-400 px-1 rounded">
                              {k}: {v}★
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-between items-center border-t border-cyan-500/5 pt-3">
                        <span className="text-yellow-500 font-extrabold text-xs">{e.salary} VC</span>
                        <button
                          onClick={() => handleHireEmployee(e.id)}
                          className="px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs rounded transition-colors cursor-pointer uppercase"
                        >
                          Send Offer
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Phase: AUCTIONS (IDEA or RESOURCE) */}
          {(phase === "IDEA_AUCTION" || phase === "RESOURCE_AUCTION") && (
            <div className="glass-card rounded-lg border border-cyan-500/20 p-6 relative overflow-hidden">
              {/* Radial glow */}
              <div className="absolute -top-1/4 -right-1/4 w-[300px] h-[300px] radial-glow-cyan pointer-events-none" />

              <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                <Gavel size={16} className="text-cyan-400" /> Live Auction Floor
              </h2>

              {activeAuction ? (
                <div className="space-y-6 relative z-10">
                  <div className="border border-cyan-500/10 bg-slate-950/40 p-6 rounded text-center">
                    <span className="text-[9px] bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 px-2 py-0.5 rounded uppercase font-bold tracking-widest">{activeAuction.category}</span>
                    <h3 className="text-2xl font-black text-white uppercase tracking-wide mt-3">{activeAuction.name}</h3>
                    <p className="text-xs text-gray-500 uppercase mt-1">Starting price: {activeAuction.base_price} VC</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-cyan-500/10 p-4 rounded text-center bg-[#081120]/20">
                      <span className="text-[9px] text-gray-500 uppercase">CURRENT BID</span>
                      <div className="text-2xl font-extrabold text-yellow-500 mt-1">{activeAuction.current_bid} VC</div>
                    </div>
                    <div className="border border-cyan-500/10 p-4 rounded text-center bg-[#081120]/20">
                      <span className="text-[9px] text-gray-500 uppercase">HIGHEST BIDDER</span>
                      <div className="text-sm font-bold text-white mt-2 uppercase max-w-[150px] truncate mx-auto">{activeAuction.highest_bidder_name}</div>
                    </div>
                  </div>

                  {/* Bidding inputs */}
                  <div className="flex gap-4 border-t border-cyan-500/10 pt-4 items-end">
                    <div className="flex-grow">
                      <label className="block text-[10px] text-cyan-400 uppercase mb-1">Enter Bid Amount (VC)</label>
                      <input
                        type="number"
                        value={bidAmount}
                        onChange={e => setBidAmount(parseInt(e.target.value))}
                        className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2.5 rounded text-sm outline-none focus:border-cyan-400 font-mono"
                      />
                    </div>
                    <button
                      onClick={handlePlaceBid}
                      className="px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-sm rounded cursor-pointer uppercase transition-all"
                      style={{ boxShadow: "0 0 15px rgba(0, 229, 255, 0.3)" }}
                    >
                      Place Bid
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center text-xs text-gray-500 py-20 uppercase font-mono tracking-wider">
                  WAITING FOR ADMIN TO LIST THE NEXT AUCTION ITEM...
                </div>
              )}
            </div>
          )}

          {/* Phase: NEGOTIATION (Trades) */}
          {phase === "NEGOTIATION" && (
            <div className="space-y-8">
              {/* Submit Trade Proposal */}
              <div className="glass-card rounded-lg border border-cyan-500/20 p-6">
                <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Handshake size={16} className="text-cyan-400" /> Propose Resource Swap
                </h2>

                <form onSubmit={handleProposeTrade} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Receiver Select */}
                    <div>
                      <label className="block text-[10px] text-cyan-400 uppercase mb-1">Target Counterparty (Company)</label>
                      <select
                        value={tradeReceiver}
                        onChange={e => {
                          setTradeReceiver(parseInt(e.target.value));
                          setTradeTakeRes([]);
                        }}
                        className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2.5 rounded text-xs outline-none focus:border-cyan-400"
                      >
                        {allCompanies.filter(c => c.id !== company?.id).map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Coins Swap fields */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] text-cyan-400 uppercase mb-1">Coins to Give</label>
                        <input
                          type="number"
                          value={tradeCoinsOffer}
                          onChange={e => setTradeCoinsOffer(parseInt(e.target.value))}
                          className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2 rounded text-xs outline-none focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-cyan-400 uppercase mb-1">Coins to Request</label>
                        <input
                          type="number"
                          value={tradeCoinsRequest}
                          onChange={e => setTradeCoinsRequest(parseInt(e.target.value))}
                          className="w-full bg-[#081120]/60 border border-cyan-500/20 text-white p-2 rounded text-xs outline-none focus:border-cyan-400"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Resource checklists */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-cyan-500/5 pt-4">
                    {/* Items we Give */}
                    <div>
                      <label className="block text-[10px] text-cyan-400 uppercase mb-2">Select Assets to Give</label>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 bg-slate-950/40 p-2 rounded border border-cyan-500/10">
                        {company?.resources?.map((r: any) => (
                          <label key={r.id} className="flex items-center gap-2 text-[10px] text-gray-300 font-mono cursor-pointer">
                            <input
                              type="checkbox"
                              checked={tradeGiveRes.includes(r.id)}
                              onChange={() => toggleSelectGive(r.id)}
                              className="accent-cyan-400"
                            />
                            {r.name.toUpperCase()}
                          </label>
                        ))}
                        {company?.resources?.length === 0 && <div className="text-[9px] text-gray-500">NO ASSETS OWNED</div>}
                      </div>
                    </div>

                    {/* Items we Take */}
                    <div>
                      <label className="block text-[10px] text-cyan-400 uppercase mb-2">Select Counterparty Assets to Request</label>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 bg-slate-950/40 p-2 rounded border border-cyan-500/10">
                        {allCompanies.find(c => c.id === tradeReceiver)?.resources?.map((r: any) => (
                          <label key={r.id} className="flex items-center gap-2 text-[10px] text-gray-300 font-mono cursor-pointer">
                            <input
                              type="checkbox"
                              checked={tradeTakeRes.includes(r.id)}
                              onChange={() => toggleSelectTake(r.id)}
                              className="accent-cyan-400"
                            />
                            {r.name.toUpperCase()}
                          </label>
                        ))}
                        {!allCompanies.find(c => c.id === tradeReceiver)?.resources?.length && <div className="text-[9px] text-gray-500">NO TARGET ASSETS</div>}
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs cursor-pointer uppercase tracking-wider transition-all"
                  >
                    Transmit Proposal
                  </button>
                </form>
              </div>

              {/* Pending Incoming Trade Proposals */}
              <div className="glass-card rounded-lg border border-cyan-500/20 p-6">
                <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Handshake size={16} className="text-cyan-400" /> Incoming Trade Offers
                </h2>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                  {incomingTradeOffers.length === 0 ? (
                    <div className="text-center text-xs text-gray-500 py-10 uppercase font-mono">No incoming trade offers.</div>
                  ) : (
                    incomingTradeOffers.map((offer) => (
                      <div key={offer.id} className="border border-cyan-500/10 bg-[#081120]/30 rounded p-4 text-xs font-mono relative">
                        <div className="text-cyan-400 font-bold mb-2">Offer from: {offer.sender_company_name.toUpperCase()}</div>
                        
                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div>
                            <span className="text-[9px] text-gray-500 uppercase">THEY OFFER:</span>
                            <div className="text-white mt-1 font-bold">{offer.coins_offer} VC</div>
                            {offer.give_resources?.map((r: string, idx: number) => (
                              <div key={idx} className="text-[10px] text-gray-400 mt-0.5">• {r}</div>
                            ))}
                          </div>

                          <div>
                            <span className="text-[9px] text-gray-500 uppercase">THEY REQUEST:</span>
                            <div className="text-white mt-1 font-bold">{offer.coins_request} VC</div>
                            {offer.take_resources?.map((r: string, idx: number) => (
                              <div key={idx} className="text-[10px] text-gray-400 mt-0.5">• {r}</div>
                            ))}
                          </div>
                        </div>

                        {offer.role === "RECEIVER" && (
                          <div className="flex gap-2 justify-end">
                            <button
                              onClick={() => handleRespondTrade(offer.id, false)}
                              className="px-3 py-1.5 bg-red-950/20 hover:bg-red-950/40 text-red-500 border border-red-500/20 text-[10px] font-bold rounded cursor-pointer uppercase"
                            >
                              <X size={10} className="inline mr-1" /> REJECT
                            </button>
                            <button
                              onClick={() => handleRespondTrade(offer.id, true)}
                              className="px-3 py-1.5 bg-green-950/20 hover:bg-green-950/40 text-green-400 border border-green-500/20 text-[10px] font-bold rounded cursor-pointer uppercase"
                            >
                              <Check size={10} className="inline mr-1" /> ACCEPT
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Phase: Pitching (Shark Tank) */}
          {phase === "PITCHING" && (
            <div className="glass-card rounded-lg border border-cyan-500/20 p-6 relative">
              <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                <Shield size={16} className="text-cyan-400" /> Shark Tank evaluation
              </h2>
              
              <div className="border border-cyan-500/10 bg-slate-950/40 p-6 rounded text-center">
                <span className="text-[9px] bg-yellow-500/20 border border-yellow-500/30 text-yellow-500 px-2 py-0.5 rounded uppercase font-bold tracking-widest">Active Pitch Session</span>
                <p className="text-gray-300 font-mono text-sm leading-relaxed mt-4">
                  Advance to the auditorium podium. Present your final pitch decks. Judges are scoring criteria weights in real-time.
                </p>
                <div className="mt-6 flex justify-center gap-4">
                  <div className="border border-cyan-500/10 bg-[#081120]/40 px-4 py-2.5 rounded text-center">
                    <span className="text-[9px] text-gray-500">PITCH SCORE ACCUMULATED</span>
                    <div className="text-2xl font-extrabold text-cyan-400 mt-1">{company?.pitch_score || 0} / 50</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Default Phase Fallback Screen */}
          {phase !== "HIRING" && phase !== "IDEA_AUCTION" && phase !== "RESOURCE_AUCTION" && phase !== "NEGOTIATION" && phase !== "PITCHING" && (
            <div className="glass-card rounded-lg border border-cyan-500/20 p-12 text-center">
              <Sparkles className="text-cyan-400 mx-auto mb-4 animate-neon-pulse" size={32} />
              <h3 className="text-lg font-bold text-white uppercase tracking-wider mb-2">RUNWAY CONSOLE READY</h3>
              <p className="text-sm font-mono text-gray-400 leading-relaxed max-w-md mx-auto">
                No active operations for this phase ({phase}). Discuss strategy with your hired developers and wait for admin to transition the simulator.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
