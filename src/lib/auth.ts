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
export interface AuthActionResult { success: boolean; user?: UserProfile; message: string; redirected?: boolean }
export function mapSupabaseUser(user: User): UserProfile {
  const raw = String(user.app_metadata['provider'] || 'unsupported').toLowerCase();
  const provider = raw === 'azure' ? 'microsoft' : raw;
  return {
    id: user.id,
    name: String(user.user_metadata['full_name'] || user.user_metadata['name'] || user.email?.split('@')[0] || 'Torcedor'),
    email: user.email,
    provider: isSocialProvider(provider) ? provider : 'unsupported',
    avatarUrl: user.user_metadata['avatar_url'] || user.user_metadata['picture'],
    createdAt: user.created_at,
  };
}
export async function signInWithSocial(provider: SocialProvider): Promise<AuthActionResult> {
  try {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
      ...(provider === 'google' ? { extraParams: { prompt: 'select_account' } } : {}),
    });
    if (result.error) return { success: false, message: 'Não foi possível entrar. Tente novamente com sua conta.' };
    if (result.redirected) return { success: true, redirected: true, message: 'Aguardando confirmação da conta…' };
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { success: false, message: 'Não foi possível confirmar sua conta. Tente novamente.' };
    return { success: true, user: mapSupabaseUser(data.user), message: 'Você está conectado.' };
  } catch {
    return { success: false, message: 'Não foi possível entrar. Verifique sua conexão e tente novamente.' };
  }
}
interface AuthState { user: UserProfile | null; session: Session | null; isLoading: boolean; isAdmin: boolean; oauthError: string | null }
const AuthContext = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({ user: null, session: null, isLoading: true, isAdmin: false, oauthError: null });
  useEffect(() => {
    let mounted = true;
    let revision = 0;
    const refresh = async () => {
      const version = ++revision;
      const { data, error } = await supabase.auth.getUser();
      if (!mounted || version !== revision) return;
      const mapped = !error && data.user ? mapSupabaseUser(data.user) : null;
      if (!mapped || !canActivateAlerts(mapped)) {
        setState({ user: null, session: null, isLoading: false, isAdmin: false, oauthError: null });
        return;
      }
      const [{ data: sessionData }, { data: admin }] = await Promise.all([
        supabase.auth.getSession(),
        supabase.rpc('has_role', { _user_id: mapped.id, _role: 'admin' }),
      ]);
      if (mounted && version === revision) setState({ user: mapped, session: sessionData.session, isLoading: false, isAdmin: admin === true, oauthError: null });
    };
    localStorage.removeItem('jogosdehoje_auth_user');
    const params = new URLSearchParams(window.location.hash.slice(1));
    const description = params.get('error_description');
    if (description) setState((previous) => ({ ...previous, oauthError: 'O acesso não foi concluído. Tente novamente.' }));
    void refresh();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        revision++;
        setState({ user: null, session: null, isLoading: false, isAdmin: false, oauthError: null });
        void router.invalidate();
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        // Auth callbacks must finish before additional Auth requests.
        setTimeout(() => { if (mounted) { void refresh(); void router.invalidate(); } }, 0);
      }
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, [router]);
  return createElement(AuthContext.Provider, { value: state }, children);
}
export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  localStorage.removeItem('jogosdehoje_push_subscribed');
  window.dispatchEvent(new Event('jogosdehoje_auth_change'));
}
export function useAuth() {
  const state = useContext(AuthContext);
  if (!state) throw new Error('AuthProvider is required');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  useEffect(() => {
    if (state.user && pendingAction) { setPendingAction(null); setIsAuthModalOpen(false); pendingAction(); }
  }, [state.user, pendingAction]);
  const requireAuth = useCallback((action: () => void) => {
    if (state.user) action();
    else { setPendingAction(() => action); setIsAuthModalOpen(true); }
  }, [state.user]);
  return {
    ...state,
    isAuthenticated: canActivateAlerts(state.user),
    isAuthModalOpen,
    openAuthModal: () => setIsAuthModalOpen(true),
    closeAuthModal: () => { setIsAuthModalOpen(false); setPendingAction(null); },
    clearOAuthError: () => {},
    requireAuth,
    handleAuthSuccess: (_user: UserProfile) => setIsAuthModalOpen(false),
    signOut,
  };
}
