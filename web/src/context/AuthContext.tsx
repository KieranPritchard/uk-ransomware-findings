"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";

export type User = { id: string; name: string; email: string };
type AuthResponse = { user: User; token: string };

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  error: unknown | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown | null>(null);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("token");

    if (!token) {
      queueMicrotask(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    api.get<User>("/me")
      .then(({ data }) => {
        if (active) setUser(data);
      })
      .catch((requestError: unknown) => {
        localStorage.removeItem("token");
        if (active) setError(requestError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post<AuthResponse>("/login", { email, password });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    setError(null);
  }

  async function register(name: string, email: string, password: string) {
    const { data } = await api.post<AuthResponse>("/register", { name, email, password });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    setError(null);
  }

  async function logout() {
    try {
      await api.post("/logout");
    } finally {
      localStorage.removeItem("token");
      setUser(null);
      setError(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
