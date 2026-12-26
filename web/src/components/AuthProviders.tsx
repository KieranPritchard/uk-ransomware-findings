"use client";

import type { ReactNode } from "react";
import { AuthProvider, type AuthAdapter } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { AccountUser } from "@/lib/api/account";

type User = AccountUser;

type AuthResponse = {
  user: User;
  token: string;
};

const authAdapter: AuthAdapter<User> = {
  async getCurrentUser(token) {
    const { data } = await api.get<User>("/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data;
  },
  async login(email, password) {
    const { data } = await api.post<AuthResponse>("/login", { email, password });
    return data;
  },
  async logout(token) {
    if (token) {
      await api.post("/logout", null, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  },
};

export default function AuthProviders({ children }: { children: ReactNode }) {
  return <AuthProvider adapter={authAdapter}>{children}</AuthProvider>;
}
