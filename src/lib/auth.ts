import { createContext, createElement, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useRouter } from '@tanstack/react-router';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../integrations/supabase/client';
import { lovable } from '../integrations/lovable';
import { isSocialProvider, canActivateAlerts, type SocialProvider } from './auth-policy';

export type AuthProviderType = SocialProvider | 'unsupported';

export interface UserProfile {
  id: string;
  name: string;
  email?: string | undefined;
  provider: AuthProviderType;
  avatarUrl?: string | undefined;
  createdAt: string;
}

export interface AuthActionResult {
  success: boolean;
  user?: UserProfile;
  message: string;
  redirected?: boolean;
}

export function mapSupabaseUser(user: User): UserProfile {
  const raw = String(user.app_metadata['provider'] || 'unsupported').toLowerCase();
  const provider = raw === 'azure' ? 'microsoft' : raw;
  return {
    id: user.id,
    name: String(
      user.user_metadata['full_name'] ||
        user.user_metadata['name'] ||
        user.email?.split('@')[0] ||
        'Torcedor'
    ),
    email: user.email,
    provider: isSocialProvider(provider) ? provider : 'unsupported',
    avatarUrl: user.user_metadata['avatar_url'] || user.user_metadata['picture'],
    createdAt: user.created_at,
  };
}

function formatOAuthErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();
  if (lower.includes('popup was blocked')) {
    return 'O navegador bloqueou a janela de login. Permita pop-ups para este site e tente novamente.';
  }
  if (lower.includes('cancelled') || lower.includes('canceled') || lower.includes('closed')) {
    return 'Login cancelado. Conclua a autenticação na conta para continuar.';
  }
  if (lower.includes('new browser tab') || lower.includes('preview mode') || lower.includes('timed out')) {
    return 'Abra o site em uma nova aba do navegador para concluir o login com sua conta.';
  }
  return 'Não foi possível entrar. Tente novamente com sua conta.';
}

export async function signInWithSocial(provider: SocialProvider): Promise<AuthActionResult> {
  try {
    const redirectUri =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : undefined;

    const result = await lovable.auth.signInWithOAuth(provider, {
      ...(redirectUri ? { redirect_uri: redirectUri } : {}),
      ...(provider === 'google' ? { extraParams: { prompt: 'select_account' } } : {}),
    });

    if (result.error) {
      return { success: false, message: formatOAuthErrorMessage(result.error) };
    }
    if (result.redirected) {
      return { success: true, redirected: true, message: 'Aguardando confirmação da conta…' };
    }

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return { success: false, message: 'Não foi possível confirmar sua conta. Tente novamente.' };
    }

    const mapped = mapSupabaseUser(data.user);
    if (!canActivateAlerts(mapped)) {
      return { success: false, message: 'Entre com Google, Microsoft ou Apple para continuar.' };
    }

    window.dispatchEvent(new Event('jogosdehoje_auth_change'));
    return { success: true, user: mapped, message: 'Você está conectado.' };
  } catch (err) {
    return { success: false, message: formatOAuthErrorMessage(err) };
  }
}

interface AuthState {
  user: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  isAdmin: boolean;
  oauthError: string | null;
  clearOAuthError: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

function consumeUrlOAuthError(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const description =
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error');

    if (description) {
      const cleanSearch = new URLSearchParams(window.location.search);
      cleanSearch.delete('error');
      cleanSearch.delete('error_code');
      cleanSearch.delete('error_description');
      const qs = cleanSearch.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
      return 'O acesso não foi concluído. Tente novamente.';
    }
  } catch {
    // URL parsing errors should not block page initialization
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<Omit<AuthState, 'clearOAuthError'>>({
    user: null,
    session: null,
    isLoading: true,
    isAdmin: false,
    oauthError: null,
  });

  const clearOAuthError = useCallback(() => {
    setState((previous) => (previous.oauthError ? { ...previous, oauthError: null } : previous));
  }, []);

  useEffect(() => {
    let mounted = true;
    let revision = 0;

    const refresh = async () => {
      const version = ++revision;
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!mounted || version !== revision) return;
        const mapped = !error && data.user ? mapSupabaseUser(data.user) : null;
        if (!mapped || !canActivateAlerts(mapped)) {
          setState((previous) => ({
            user: null,
            session: null,
            isLoading: false,
            isAdmin: false,
            oauthError: previous.oauthError,
          }));
          return;
        }
        const [{ data: sessionData }, { data: admin }] = await Promise.all([
          supabase.auth.getSession(),
          supabase.rpc('has_role', { _user_id: mapped.id, _role: 'admin' }),
        ]);
        if (mounted && version === revision) {
          setState({
            user: mapped,
            session: sessionData.session,
            isLoading: false,
            isAdmin: admin === true,
            oauthError: null,
          });
        }
      } catch {
        if (mounted && version === revision) {
          setState((previous) => ({
            ...previous,
            user: null,
            session: null,
            isLoading: false,
            isAdmin: false,
          }));
        }
      }
    };

    try {
      localStorage.removeItem('jogosdehoje_auth_user');
    } catch {
      // Ignore storage access errors
    }

    const urlErr = consumeUrlOAuthError();
    if (urlErr) {
      setState((previous) => ({ ...previous, oauthError: urlErr }));
    }

    void refresh();

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        revision++;
        setState({ user: null, session: null, isLoading: false, isAdmin: false, oauthError: null });
        void router.invalidate();
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED') {
        // Auth callbacks must finish before additional Auth requests.
        setTimeout(() => {
          if (mounted) {
            void refresh();
            void router.invalidate();
          }
        }, 0);
      }
    });

    const handleManualSync = () => {
      if (mounted) void refresh();
    };
    window.addEventListener('jogosdehoje_auth_change', handleManualSync);

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
      window.removeEventListener('jogosdehoje_auth_change', handleManualSync);
    };
  }, [router]);

  const contextValue: AuthState = {
    ...state,
    clearOAuthError,
  };

  return createElement(AuthContext.Provider, { value: contextValue }, children);
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  try {
    localStorage.removeItem('jogosdehoje_push_subscribed');
  } catch {
    // Ignore storage access errors
  }
  window.dispatchEvent(new Event('jogosdehoje_auth_change'));
}

export function useAuth() {
  const state = useContext(AuthContext);
  if (!state) throw new Error('AuthProvider is required');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const isAuthenticated = canActivateAlerts(state.user);

  useEffect(() => {
    if (isAuthenticated && pendingAction) {
      const actionToRun = pendingAction;
      setPendingAction(null);
      setIsAuthModalOpen(false);
      actionToRun();
    }
  }, [isAuthenticated, pendingAction]);

  const requireAuth = useCallback(
    (action: () => void) => {
      if (canActivateAlerts(state.user)) {
        action();
      } else {
        setPendingAction(() => action);
        setIsAuthModalOpen(true);
      }
    },
    [state.user]
  );

  return {
    ...state,
    isAuthenticated,
    isAuthModalOpen,
    openAuthModal: () => setIsAuthModalOpen(true),
    closeAuthModal: () => {
      setIsAuthModalOpen(false);
      setPendingAction(null);
    },
    requireAuth,
    handleAuthSuccess: (_user: UserProfile) => {
      setIsAuthModalOpen(false);
    },
    signOut,
  };
}
