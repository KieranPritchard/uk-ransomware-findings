import axios from "axios";

const rawBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

export const api = axios.create({
  baseURL: rawBaseUrl.endsWith("/api") ? rawBaseUrl : `${rawBaseUrl}/api`,
  headers: { Accept: "application/json" },
  // Sends the session cookie with every request
  withCredentials: true,
});