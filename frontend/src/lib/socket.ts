import { io, Socket } from "socket.io-client";

let socketInstance: Socket | null = null;

export const getSocket = (token?: string): Socket | null => {
  if (typeof window === "undefined") return null;

  if (!socketInstance) {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    socketInstance = io(backendUrl, {
      path: "/socket.io",
      auth: token ? { token } : {},
      autoConnect: false,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });
  } else if (token) {
    // Update auth parameters dynamically
    socketInstance.auth = { token };
  }

  return socketInstance;
};

export const connectSocket = (token: string) => {
  const s = getSocket(token);
  if (s && !s.connected) {
    s.connect();
    console.log("Connecting Socket.IO client...");
  }
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    console.log("Disconnected Socket.IO client.");
  }
};
