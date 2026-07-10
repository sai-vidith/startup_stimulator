import { create } from "zustand";
import { getSocket, connectSocket, disconnectSocket } from "../lib/socket";
import { audio } from "../lib/audio";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface GameState {
  token: string | null;
  user: any | null;
  phase: string;
  phaseStartTime: string | null;
  phaseEndTime: string | null;
  isPaused: boolean;
  isFrozen: boolean;
  company: any | null;
  leaderboard: any[];
  availableEmployees: any[];
  activeAuction: any | null;
  incomingTradeOffers: any[];
  breakingNews: { title: string; message: string; priority: string } | null;
  isConnected: boolean;

  setToken: (token: string | null) => void;
  setUser: (user: any) => void;
  setConnection: (status: boolean) => void;
  setBreakingNews: (news: any | null) => void;
  syncPhase: (phase: string, start: string, end: string, isPaused: boolean, isFrozen: boolean) => void;
  
  // API Fetch Actions
  fetchMe: () => Promise<any>;
  fetchMyCompany: () => Promise<void>;
  fetchLeaderboard: () => Promise<void>;
  fetchEmployees: () => Promise<void>;
  fetchActiveAuction: () => Promise<void>;
  fetchIncomingTrades: () => Promise<void>;

  // Socket Actions
  initSocket: () => void;
  cleanupSocket: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  token: typeof window !== "undefined" ? localStorage.getItem("token") : null,
  user: null,
  phase: "REGISTRATION",
  phaseStartTime: null,
  phaseEndTime: null,
  isPaused: false,
  isFrozen: false,
  company: null,
  leaderboard: [],
  availableEmployees: [],
  activeAuction: null,
  incomingTradeOffers: [],
  breakingNews: null,
  isConnected: false,

  setToken: (token) => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
    set({ token });
  },

  setUser: (user) => set({ user }),
  setConnection: (isConnected) => set({ isConnected }),
  setBreakingNews: (breakingNews) => set({ breakingNews }),
  
  syncPhase: (phase, start, end, isPaused, isFrozen) => {
    set({ phase, phaseStartTime: start, phaseEndTime: end, isPaused, isFrozen });
  },

  fetchMe: async () => {
    const { token } = get();
    if (!token) return null;
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        set({ user: data });
        if (data.company) {
          get().fetchMyCompany();
        }
        return data;
      } else {
        // Token expired or invalid
        get().setToken(null);
        set({ user: null, company: null });
        return null;
      }
    } catch (e) {
      console.error(e);
      return null;
    }
  },

  fetchMyCompany: async () => {
    const { token } = get();
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/api/company/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        set({ company: data });
      }
    } catch (e) {
      console.error(e);
    }
  },

  fetchLeaderboard: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/live/leaderboard`);
      if (res.ok) {
        const data = await res.json();
        set({ leaderboard: data });
      }
    } catch (e) {
      console.error(e);
    }
  },

  fetchEmployees: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/marketplace/employees`);
      if (res.ok) {
        const data = await res.json();
        set({ availableEmployees: data });
      }
    } catch (e) {
      console.error(e);
    }
  },

  fetchActiveAuction: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auction/active`);
      if (res.ok) {
        const data = await res.json();
        set({ activeAuction: data.active ? data : null });
      }
    } catch (e) {
      console.error(e);
    }
  },

  fetchIncomingTrades: async () => {
    const { token } = get();
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/api/trade/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        set({ incomingTradeOffers: data });
      }
    } catch (e) {
      console.error(e);
    }
  },

  initSocket: () => {
    const { token } = get();
    if (!token) return;

    connectSocket(token);
    const socket = getSocket(token);
    if (!socket) return;

    // Remove existing listeners to prevent duplicates on reconnect
    socket.off("connect");
    socket.off("disconnect");
    socket.off("phase_change");
    socket.off("breaking_news");
    socket.off("leaderboard_update");
    socket.off("auction_bid");
    socket.off("auction_ended");
    socket.off("company_update");
    socket.off("hiring_update");
    socket.off("marketplace_hired");
    socket.off("trade_offer_received");
    socket.off("trade_offer_status");

    socket.on("connect", () => {
      set({ isConnected: true });
      console.log("Socket.IO connected to server.");
    });

    socket.on("disconnect", () => {
      set({ isConnected: false });
      console.log("Socket.IO disconnected from server.");
    });

    socket.on("phase_change", (data: any) => {
      set({
        phase: data.phase,
        phaseStartTime: data.phase_start_time,
        phaseEndTime: data.phase_end_time,
        isPaused: data.is_paused,
        isFrozen: data.is_frozen,
      });
      audio.playAlert();
      // Refetch core state
      get().fetchMe();
      get().fetchLeaderboard();
      get().fetchEmployees();
      get().fetchActiveAuction();
    });

    socket.on("breaking_news", (data: any) => {
      set({ breakingNews: data });
      
      if (data.title.includes("CRASH") || data.message.includes("Crash") || data.message.includes("lose")) {
        audio.playCrash();
      } else {
        audio.playAlert();
      }

      // Automatically hide news after 6 seconds
      setTimeout(() => {
        set({ breakingNews: null });
      }, 6000);
    });

    socket.on("leaderboard_update", (data: any) => {
      set({ leaderboard: data.leaderboard });
    });

    socket.on("auction_bid", (data: any) => {
      set({ activeAuction: data });
      audio.playBeep(700, 0.06);
    });

    socket.on("auction_ended", (data: any) => {
      set({ activeAuction: null });
      audio.playSuccess();
      get().fetchLeaderboard();
      get().fetchMyCompany();
    });

    socket.on("company_update", (data: any) => {
      set((state) => {
        if (state.company && state.company.id === data.company_id) {
          return {
            company: {
              ...state.company,
              coins: data.coins,
              valuation: data.valuation,
              innovation_score: data.scores.innov,
              market_score: data.scores.market,
              technical_score: data.scores.tech,
            },
          };
        }
        return {};
      });
    });

    socket.on("hiring_update", (data: any) => {
      audio.playSuccess();
      get().fetchMyCompany();
      get().fetchEmployees();
    });

    socket.on("marketplace_hired", (data: any) => {
      // Remove from available hires list
      set((state) => ({
        availableEmployees: state.availableEmployees.filter((e) => e.id !== data.user_id),
      }));
    });

    socket.on("trade_offer_received", (data: any) => {
      audio.playSuccess();
      set((state) => ({
        incomingTradeOffers: [data, ...state.incomingTradeOffers],
      }));
    });

    socket.on("trade_offer_status", (data: any) => {
      if (data.status === "ACCEPTED") {
        audio.playSuccess();
      } else {
        audio.playBeep(300, 0.2); // Low rejection tone
      }
      get().fetchMyCompany();
      get().fetchIncomingTrades();
    });
  },

  cleanupSocket: () => {
    disconnectSocket();
    set({ isConnected: false });
  },
}));
