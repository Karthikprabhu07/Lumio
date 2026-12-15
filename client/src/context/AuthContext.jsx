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

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await getMeRequest();
      setUser(data.user || null);
      return data.user || null;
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
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginRequest(payload);
    if (data?.token) {
      setAuthToken(data.token);
    }
    setUser(data.user);
    return data.user;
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
      refreshUser,
    }),
    [user, isLoading, register, login, logout, updateProfile, uploadAvatar, refreshUser]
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
