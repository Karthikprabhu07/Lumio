import { io } from "socket.io-client";

const resolveSocketUrl = () => {
  const rawSocketUrl = import.meta.env.VITE_SOCKET_URL;
  if (rawSocketUrl) {
    return rawSocketUrl.replace(/\/+$/, "");
  }

  const rawApiUrl = import.meta.env.VITE_API_URL;
  if (rawApiUrl) {
    return rawApiUrl.replace(/\/+$/, "").replace(/\/api$/, "");
  }

  throw new Error(
    "VITE_SOCKET_URL (or VITE_API_URL) must be configured in client environment"
  );
};

let socketInstance = null;

export const getSocketClient = () => {
  if (!socketInstance) {
    socketInstance = io(resolveSocketUrl(), {
      withCredentials: true,
      autoConnect: false,
      transports: ["websocket", "polling"],
      upgrade: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      randomizationFactor: 0.5,
      timeout: 20000,
    });
  }
  return socketInstance;
};

export const disconnectSocketClient = () => {
  if (socketInstance) {
    socketInstance.disconnect();
  }
};
