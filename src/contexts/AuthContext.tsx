import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { UserRole } from '../types/entities';

export interface AuthProfile {
  id: string;
  full_name: string;
  email: string;
  position: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthContextValue {
  user: User | null;
  profile: AuthProfile | null;
  isLoading: boolean;
  profileError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      setUser(session?.user ?? null);
      setSessionReady(true);

      if (!session) {
        setProfile(null);
        setProfileLoading(false);
        setProfileError(null);
      }
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        setProfileError('Не удалось проверить сохранённую сессию. Попробуйте войти ещё раз.');
      }

      setUser(data.session?.user ?? null);
      setSessionReady(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!sessionReady) return;

    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      setProfileError(null);
      return;
    }

    let cancelled = false;
    setProfileLoading(true);
    setProfileError(null);

    const loadProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, position, role, is_active, created_at, updated_at')
        .eq('id', user.id)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setProfile(null);
        setProfileError('Не удалось загрузить профиль пользователя. Обратитесь к администратору.');
      } else if (!data) {
        setProfile(null);
        setProfileError('Профиль для этой учётной записи не найден. Обратитесь к администратору.');
      } else {
        setProfile({
          ...data,
          role: data.role as UserRole,
        });
      }

      setProfileLoading(false);
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [sessionReady, user?.id]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      isLoading: !sessionReady || (!!user && profileLoading),
      profileError,
      signIn,
      signOut,
    }),
    [user, profile, sessionReady, profileLoading, profileError, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
