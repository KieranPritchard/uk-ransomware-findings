"use client";

import type { ReactNode } from "react";
import { isAxiosError } from "axios";
import { AuthProvider, type AuthAdapter } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { AccountUser } from "@/lib/api/account";

type User = AccountUser;

const isUnauthorised = (error: unknown) =>
  isAxiosError(error) && error.response?.status === 401;

const authAdapter: AuthAdapter<User> = {
  async getCurrentUser() {
    try {
      const { data } = await api.get<User>("/me");
      return data;
    } catch (error) {
      if (isUnauthorised(error)) return null;
      throw error;
    }
  },
  async login(email, password) {
    const { data } = await api.post<{ user: User }>("/login", { email, password });
    return data;
  },
  async logout() {
    try {
      await api.post("/logout");
    } catch (error) {
      // An expired session is already logged out
      if (!isUnauthorised(error)) throw error;
    }
  },
};

export default function AuthProviders({ children }: { children: ReactNode }) {
  return <AuthProvider adapter={authAdapter}>{children}</AuthProvider>;
}