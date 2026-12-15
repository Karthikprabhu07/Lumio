import { io } from "socket.io-client";
import { getAuthToken } from "../services/api";
import { resolveSocketUrl } from "../utils/platform";

export const SOCKET_URL = resolveSocketUrl();

let socketInstance = null;

export const getSocketClient = () => {
  const token = getAuthToken();
  if (!socketInstance) {
    socketInstance = io(resolveSocketUrl() || SOCKET_URL, {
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
