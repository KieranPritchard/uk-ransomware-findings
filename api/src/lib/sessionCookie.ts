import type { CookieOptions } from "express";

export const SESSION_COOKIE = "session";

export const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
};