'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

// Defines the calls the auth backend has to provide
export interface AuthAdapter<TUser> {
    getCurrentUser: (token: string) => Promise<TUser>;
    login: (email: string, password: string) => Promise<{ token: string; user: TUser }>;
    logout: (token: string | null) => Promise<void>;
}

// Defines what the context exposes to components
export interface AuthContextValue<TUser> {
    user: TUser | null;
    // True only while the initial session is being restored
    loading: boolean;
    error: unknown | null;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

// Defines the props for the provider
interface AuthProviderProps<TUser> {
    children: ReactNode;
    adapter: AuthAdapter<TUser>;
    tokenStorageKey?: string;
}

// Creates the auth context
const AuthContext = createContext<AuthContextValue<unknown> | null>(null);

export function AuthProvider<TUser>({
    children,
    adapter,
    tokenStorageKey = 'token',
}: AuthProviderProps<TUser>): React.JSX.Element {
    // Holds the current user and request state
    const [user, setUser] = useState<TUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<unknown | null>(null);

    // Restores the session from a stored token on load
    useEffect(() => {
        let active = true;

        const restoreSession = async (): Promise<void> => {
            try {
                const token = window.localStorage.getItem(tokenStorageKey);
                if (token) {
                    const currentUser = await adapter.getCurrentUser(token);
                    if (active) setUser(currentUser);
                }
            } catch (reason) {
                if (active) setError(reason);
            } finally {
                if (active) setLoading(false);
            }
        };

        void restoreSession();
        return () => {
            active = false;
        };
    }, [adapter, tokenStorageKey]);

    // Logs in and stores the token
    const login = useCallback(async (email: string, password: string): Promise<void> => {
        setError(null);
        try {
            const session = await adapter.login(email, password);
            window.localStorage.setItem(tokenStorageKey, session.token);
            setUser(session.user);
        } catch (reason) {
            setError(reason);
            throw reason;
        }
    }, [adapter, tokenStorageKey]);

    // Logs out and clears the session, even if the request fails
    const logout = useCallback(async (): Promise<void> => {
        setError(null);
        try {
            const token = window.localStorage.getItem(tokenStorageKey);
            await adapter.logout(token);
        } catch (reason) {
            setError(reason);
            throw reason;
        } finally {
            window.localStorage.removeItem(tokenStorageKey);
            setUser(null);
        }
    }, [adapter, tokenStorageKey]);

    // Memoises the value to avoid unnecessary re-renders
    const value = useMemo(
        () => ({ user, loading, error, login, logout }),
        [user, loading, error, login, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Gives components access to the auth context
export function useAuth<TUser>(): AuthContextValue<TUser> {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context as AuthContextValue<TUser>;
}