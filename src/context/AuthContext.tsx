import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Tables } from '../types/database.types';
import { UserRole } from '../types/entities';

export type AuthProfile = Tables<'profiles'>;

interface AuthContextValue {
  session: Session | null;
  profile: AuthProfile | null;
  isLoading: boolean;
  profileError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      setProfile(null);
      setProfileError(error.message);
      return;
    }

    setProfile(data);
    setProfileError(data ? null : 'Профиль пользователя ещё не создан. Обратитесь к администратору.');
  }, []);

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);

      if (!nextSession) {
        setProfile(null);
        setProfileError(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      Promise.resolve().then(() => {
        if (mounted) void loadProfile(nextSession.user.id).finally(() => {
          if (mounted) setIsLoading(false);
        });
      });
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setProfileError(error.message);
        setSession(null);
        setIsLoading(false);
        return;
      }

      setSession(data.session);
      if (data.session) {
        void loadProfile(data.session.user.id).finally(() => {
          if (mounted) setIsLoading(false);
        });
      } else {
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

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
    setSession(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!data.user) {
      setProfile(null);
      return;
    }
    await loadProfile(data.user.id);
  }, [loadProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({ session, profile, isLoading, profileError, signIn, signOut, refreshProfile }),
    [session, profile, isLoading, profileError, signIn, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

export function profileToDemoUser(profile: AuthProfile) {
  return {
    id: profile.id,
    fullName: profile.full_name || profile.email,
    login: profile.email,
    role: profile.role as UserRole,
    position: profile.position || 'Пользователь системы',
    email: profile.email,
    isActive: profile.is_active,
    lastDemoLoginAt: profile.updated_at,
  };
}
