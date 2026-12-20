'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface AuthAdapter<TUser> {
    getCurrentUser: (token: string) => Promise<TUser>;
    login: (email: string, password: string) => Promise<{ token: string; user: TUser }>;
    logout: (token: string | null) => Promise<void>;
}

export interface AuthContextValue<TUser> {
    user: TUser | null;
    loading: boolean;
    error: unknown | null;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

interface AuthProviderProps<TUser> {
    children: ReactNode;
    adapter: AuthAdapter<TUser>;
    tokenStorageKey?: string;
}

const AuthContext = createContext<AuthContextValue<unknown> | null>(null);

export function AuthProvider<TUser>({
    children,
    adapter,
    tokenStorageKey = 'token',
}: AuthProviderProps<TUser>): React.JSX.Element {
    const [user, setUser] = useState<TUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<unknown | null>(null);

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

    const login = useCallback(async (email: string, password: string): Promise<void> => {
        setLoading(true);
        setError(null);
        try {
            const session = await adapter.login(email, password);
            window.localStorage.setItem(tokenStorageKey, session.token);
            setUser(session.user);
        } catch (reason) {
            setError(reason);
            throw reason;
        } finally {
            setLoading(false);
        }
    }, [adapter, tokenStorageKey]);

    const logout = useCallback(async (): Promise<void> => {
        setLoading(true);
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
            setLoading(false);
        }
    }, [adapter, tokenStorageKey]);

    const value = useMemo(
        () => ({ user, loading, error, login, logout }),
        [user, loading, error, login, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth<TUser>(): AuthContextValue<TUser> {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context as AuthContextValue<TUser>;
}