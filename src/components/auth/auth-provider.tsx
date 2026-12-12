'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getCurrentUser, hasSessionHint, logout } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/errors';
import type { User } from '@/lib/api/schemas/auth';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  refresh: () => Promise<User | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!hasSessionHint()) {
      setUser(null);
      setError(null);
      return null;
    }

    try {
      const current = await getCurrentUser();
      setUser(current);
      setError(null);
      return current;
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not check your session',
      );
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    refresh().finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [refresh]);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } catch (logoutError) {
      if (
        !(logoutError instanceof ApiError) ||
        (logoutError.status !== 401 && logoutError.status !== 403)
      ) {
        throw logoutError;
      }
    } finally {
      setUser(null);
      setError(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, error, setUser, refresh, signOut }),
    [user, loading, error, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
