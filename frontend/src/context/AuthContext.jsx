import { createContext, useContext, useEffect, useState } from "react";

import api, { TOKEN_KEY } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await api.get("/auth/me");

        setUser(
          response.data.user ||
            response.data.data?.user ||
            response.data.data ||
            null,
        );
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);

    if (response.data.token) {
      localStorage.setItem(TOKEN_KEY, response.data.token);
    }

    const loggedInUser =
      response.data.user ||
      response.data.data?.user ||
      response.data.data ||
      null;

    if (loggedInUser) {
      setUser(loggedInUser);
    } else {
      const meResponse = await api.get("/auth/me");
      setUser(
        meResponse.data.user ||
          meResponse.data.data?.user ||
          meResponse.data.data ||
          null,
      );
    }

    return response.data;
  };

  const register = async (userData) => {
    return api.post("/auth/register", userData);
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
