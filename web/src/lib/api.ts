import axios from "axios";

const rawBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

export const api = axios.create({
  baseURL: rawBaseUrl.endsWith("/api") ? rawBaseUrl : `${rawBaseUrl}/api`,
  headers: { Accept: "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
