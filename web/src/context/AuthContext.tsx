'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

// Defines the calls the auth backend has to provide
export interface AuthAdapter<TUser> {
    // Resolves to null when there is no valid session
    getCurrentUser: () => Promise<TUser | null>;
    login: (email: string, password: string) => Promise<{ user: TUser }>;
    logout: () => Promise<void>;
}

// Defines what the context exposes to components
export interface AuthContextValue<TUser> {
    user: TUser | null;
    // True only while the initial session is being restored
    loading: boolean;
    error: unknown | null;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    // Forgets the user after the server has already ended the session
    clearSession: () => void;
    refreshUser: () => Promise<void>;
}

// Defines the props for the provider
interface AuthProviderProps<TUser> {
    children: ReactNode;
    adapter: AuthAdapter<TUser>;
}

// Creates the auth context
const AuthContext = createContext<AuthContextValue<unknown> | null>(null);

export function AuthProvider<TUser>({
    children,
    adapter,
}: AuthProviderProps<TUser>): React.JSX.Element {
    // Holds the current user and request state
    const [user, setUser] = useState<TUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<unknown | null>(null);

    // Restores the session from the cookie on load
    useEffect(() => {
        let active = true;

        const restoreSession = async (): Promise<void> => {
            try {
                const currentUser = await adapter.getCurrentUser();
                if (active) setUser(currentUser);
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
    }, [adapter]);

    const refreshUser = useCallback(async () => {
        setUser(await adapter.getCurrentUser());
    }, [adapter]);

    // Logs in; the server sets the cookie
    const login = useCallback(async (email: string, password: string): Promise<void> => {
        setError(null);
        try {
            const session = await adapter.login(email, password);
            setUser(session.user);
        } catch (reason) {
            setError(reason);
            throw reason;
        }
    }, [adapter]);

    // Logs out; only clears the user once the server has ended the session
    const logout = useCallback(async (): Promise<void> => {
        setError(null);
        try {
            await adapter.logout();
            setUser(null);
        } catch (reason) {
            setError(reason);
            throw reason;
        }
    }, [adapter]);

    const clearSession = useCallback(() => setUser(null), []);

    // Memoises the value to avoid unnecessary re-renders
    const value = useMemo(
        () => ({ user, loading, error, login, logout, clearSession, refreshUser }),
        [user, loading, error, login, logout, clearSession, refreshUser],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Gives components access to the auth context
export function useAuth<TUser>(): AuthContextValue<TUser> {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context as AuthContextValue<TUser>;
}