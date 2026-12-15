import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { clearAuthToken, setAuthToken } from "../services/api";
import {
  getMeRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
  updateProfileRequest,
  uploadAvatarRequest,
} from "../services/authService";
import { regenerateConnectCodeRequest, savePublicKeyRequest } from "../services/chatService";
import { initUserKeys } from "../utils/cryptoEngine";

const AuthContext = createContext(null);

async function syncUserE2EEKeys(rawUser) {
  const userId = rawUser?.id || rawUser?._id;
  if (!userId) return rawUser;

  try {
    const keys = await initUserKeys(userId);
    if (keys?.publicKeyString && rawUser.publicKey !== keys.publicKeyString) {
      const updated = await savePublicKeyRequest(keys.publicKeyString);
      if (updated?.user) {
        return updated.user;
      }
    }
  } catch (err) {
    console.error("[E2EE] Failed to sync device public key:", err);
  }

  return rawUser;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await getMeRequest();
      const syncedUser = data.user ? await syncUserE2EEKeys(data.user) : null;
      setUser(syncedUser);
      return syncedUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const register = useCallback(async (payload) => {
    const data = await registerRequest(payload);
    if (data?.token) {
      setAuthToken(data.token);
    }
    const syncedUser = await syncUserE2EEKeys(data.user);
    setUser(syncedUser);
    return syncedUser;
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginRequest(payload);
    if (data?.token) {
      setAuthToken(data.token);
    }
    const syncedUser = await syncUserE2EEKeys(data.user);
    setUser(syncedUser);
    return syncedUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearAuthToken();
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await updateProfileRequest(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const uploadAvatar = useCallback(async (file) => {
    const data = await uploadAvatarRequest(file);
    setUser(data.user);
    return data.user;
  }, []);

  const regenerateConnectCode = useCallback(async () => {
    const data = await regenerateConnectCodeRequest();
    if (data?.user) {
      setUser(data.user);
    }
    return data?.user || null;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      register,
      login,
      logout,
      updateProfile,
      uploadAvatar,
      regenerateConnectCode,
      refreshUser,
    }),
    [
      user,
      isLoading,
      register,
      login,
      logout,
      updateProfile,
      uploadAvatar,
      regenerateConnectCode,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
