import { io } from "socket.io-client";
import { getAuthToken } from "../services/api";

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
  const token = getAuthToken();
  if (!socketInstance) {
    socketInstance = io(resolveSocketUrl(), {
      withCredentials: true,
      auth: { token },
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
  } else {
    socketInstance.auth = { token };
  }
  return socketInstance;
};

export const disconnectSocketClient = () => {
  if (socketInstance) {
    socketInstance.auth = { token: null };
    socketInstance.disconnect();
  }
};
