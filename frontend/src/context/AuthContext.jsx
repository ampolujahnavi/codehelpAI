import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  authApi,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens?.access) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authApi.getProfile();
      setUser(res.data);
    } catch {
      clearStoredTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (identifier, password, remember = true) => {
    const res = await authApi.login({ identifier, password });
    setStoredTokens(res.data.tokens, remember);
    setUser(res.data.user);
    return res.data;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    setStoredTokens(res.data.tokens, true);
    setUser(res.data.user);
    return res.data;
  };

  const logout = async () => {
    const tokens = getStoredTokens();
    try {
      if (tokens?.refresh) {
        await authApi.logout(tokens.refresh);
      }
    } catch {
      // Clear local session regardless of server response
    } finally {
      clearStoredTokens();
      setUser(null);
    }
  };

  const refreshProfile = async () => {
    const res = await authApi.getProfile();
    setUser(res.data);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
