import { useState, useEffect, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../integrations/supabase/client';

export type AuthProviderType = 'google' | 'microsoft' | 'apple' | 'email';

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  provider: AuthProviderType;
  avatarUrl?: string;
  emailConfirmed?: boolean;
  createdAt: string;
}

export interface AuthProviderSettings {
  google: boolean;
  apple: boolean;
  microsoft: boolean;
  email: boolean;
  phone: boolean;
  mailerAutoconfirm: boolean;
  loaded: boolean;
}

export interface AuthActionResult {
  success: boolean;
  user?: UserProfile;
  message: string;
  code?: 'provider_disabled' | 'needs_confirmation' | 'invalid_credentials' | 'unknown';
  needsConfirmation?: boolean;
}

const LEGACY_FAKE_STORAGE_KEY = 'jogosdehoje_auth_user';

const AUTHORIZED_ADMIN_EMAILS = [
  'klaw.com@gmail.com',
  'klawdhynney@gmail.com',
];

/**
 * Verifica estritamente se o e-mail verificado possui privilégios de gestor
 */
export function isAuthorizedAdmin(email?: string | null): boolean {
  if (!email) return false;
  return AUTHORIZED_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/**
 * Converte um usuário autenticado real do Supabase Auth em UserProfile
 */
export function mapSupabaseUser(supaUser: User): UserProfile {
  const rawProvider = (supaUser.app_metadata?.provider || 'email').toLowerCase();
  let provider: AuthProviderType = 'email';
  if (rawProvider === 'google') provider = 'google';
  else if (rawProvider === 'apple') provider = 'apple';
  else if (rawProvider === 'azure' || rawProvider === 'microsoft') provider = 'microsoft';

  const fullName =
    supaUser.user_metadata?.full_name ||
    supaUser.user_metadata?.name ||
    supaUser.email?.split('@')[0] ||
    'Torcedor';

  return {
    id: supaUser.id,
    name: String(fullName),
    email: supaUser.email,
    phone: supaUser.phone || undefined,
    provider,
    avatarUrl: supaUser.user_metadata?.avatar_url || supaUser.user_metadata?.picture,
    emailConfirmed: Boolean(supaUser.email_confirmed_at || supaUser.confirmed_at || provider !== 'email'),
    createdAt: supaUser.created_at,
  };
}

let cachedSettings: { timestamp: number; data: AuthProviderSettings } | null = null;

/**
 * Consulta ao vivo no servidor Supabase/Lovable Cloud quais provedores reais estão habilitados
 */
export async function fetchAuthProviderSettings(forceRefresh = false): Promise<AuthProviderSettings> {
  const fallback: AuthProviderSettings = {
    google: false,
    apple: false,
    microsoft: false,
    email: false,
    phone: false,
    mailerAutoconfirm: false,
    loaded: false,
  };

  if (typeof window === 'undefined') return fallback;

  if (!forceRefresh && cachedSettings && Date.now() - cachedSettings.timestamp < 30_000) {
    return cachedSettings.data;
  }

  const supabaseUrl = (import.meta.env['VITE_SUPABASE_URL'] || '').replace(/\/+$/, '');
  const supabaseKey = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] || '';

  if (!supabaseUrl || !supabaseKey) return fallback;

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
    });

    if (!res.ok) return fallback;
    const raw = (await res.json()) as {
      external?: Record<string, boolean>;
      mailer_autoconfirm?: boolean;
    };

    const ext = raw?.external || {};
    const parsed: AuthProviderSettings = {
      google: ext.google === true,
      apple: ext.apple === true,
      microsoft: ext.azure === true,
      email: ext.email === true,
      phone: ext.phone === true,
      mailerAutoconfirm: raw?.mailer_autoconfirm === true,
      loaded: true,
    };

    cachedSettings = { timestamp: Date.now(), data: parsed };
    return parsed;
  } catch {
    return fallback;
  }
}

function getSafeRedirectUrl(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return `${window.location.origin}${window.location.pathname}`;
}

function translateAuthError(message: string): { text: string; code: AuthActionResult['code'] } {
  const lower = (message || '').toLowerCase();

  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return {
      text: 'Este provedor de login ainda não está ativado nas configurações de Autenticação do Lovable Cloud.',
      code: 'provider_disabled',
    };
  }
  if (lower.includes('email logins are disabled') || lower.includes('email_provider_disabled')) {
    return {
      text: 'O login por E-mail ainda está desativado nas configurações de Autenticação do Lovable Cloud.',
      code: 'provider_disabled',
    };
  }
  if (lower.includes('invalid login credentials')) {
    return {
      text: 'E-mail ou senha incorretos. Verifique seus dados ou crie uma conta.',
      code: 'invalid_credentials',
    };
  }
  if (lower.includes('email not confirmed')) {
    return {
      text: 'Seu e-mail ainda não foi confirmado. Abra o link enviado para sua caixa de entrada ou spam.',
      code: 'needs_confirmation',
    };
  }
  if (lower.includes('user already registered')) {
    return {
      text: 'Este e-mail já está cadastrado. Acesse pela aba "Entrar".',
      code: 'unknown',
    };
  }
  if (lower.includes('weak_password') || lower.includes('password should be')) {
    return {
      text: 'Senha muito fraca ou comum. Escolha uma senha mais segura (mínimo 8 caracteres com letras e números).',
      code: 'unknown',
    };
  }
  if (lower.includes('otp_expired') || lower.includes('token has expired') || lower.includes('invalid otp')) {
    return {
      text: 'Código inválido ou expirado. Solicite um novo código para seu e-mail.',
      code: 'invalid_credentials',
    };
  }

  return {
    text: message || 'Não foi possível autenticar. Tente novamente.',
    code: 'unknown',
  };
}

/**
 * Autenticação Social REAL via Supabase OAuth (Google, Apple, Microsoft)
 * Obriga o usuário a entrar com sua conta real no provedor oficial.
 */
export async function signInWithSocial(
  provider: 'google' | 'microsoft' | 'apple'
): Promise<AuthActionResult> {
  const providerLabels: Record<'google' | 'microsoft' | 'apple', string> = {
    google: 'Google',
    microsoft: 'Microsoft',
    apple: 'Apple',
  };
  const label = providerLabels[provider];
  const supabaseProvider = provider === 'microsoft' ? 'azure' : provider;

  try {
    // Verifica previamente se o provedor OAuth está ativo no servidor para evitar tela JSON 400
    const settings = await fetchAuthProviderSettings(true);
    if (settings.loaded && !settings[provider]) {
      return {
        success: false,
        code: 'provider_disabled',
        message: `O login real com ${label} está desativado no servidor (Lovable Cloud → Users → Auth Settings). Ative o provedor ${label} no painel para liberar o acesso.`,
      };
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: supabaseProvider,
      options: {
        redirectTo: getSafeRedirectUrl(),
        skipBrowserRedirect: true,
        queryParams: provider === 'google' ? { prompt: 'select_account' } : undefined,
      },
    });

    if (error) {
      const translated = translateAuthError(error.message);
      return { success: false, message: translated.text, code: translated.code };
    }

    if (!data?.url) {
      return {
        success: false,
        message: `Não foi possível iniciar autenticação com ${label}.`,
      };
    }

    // Valida rapidamente se o endpoint authorize não retorna erro 400 (provedor desabilitado)
    try {
      const supabaseKey = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] || '';
      const probe = await fetch(data.url, {
        method: 'GET',
        redirect: 'manual',
        headers: supabaseKey ? { apikey: supabaseKey } : undefined,
      });

      if (probe.status === 400 || probe.status === 422) {
        const bodyText = await probe.text();
        if (bodyText.includes('provider is not enabled') || bodyText.includes('validation_failed')) {
          return {
            success: false,
            code: 'provider_disabled',
            message: `O login real com ${label} não está habilitado no servidor (Lovable Cloud → Users → Auth Settings).`,
          };
        }
      }
    } catch {
      // Redirect cross-origin pode disparar erro de CORS em mode manual se já deu 302 para accounts.google.com - isso é esperado quando ativo!
    }

    if (typeof window !== 'undefined') {
      window.location.assign(data.url);
    }

    return {
      success: true,
      message: `Redirecionando para login oficial ${label}...`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const translated = translateAuthError(msg);
    return {
      success: false,
      code: translated.code,
      message: translated.text,
    };
  }
}

/**
 * Login REAL com E-mail e Senha via Supabase Auth
 */
export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return { success: false, message: 'Digite um endereço de e-mail válido.' };
  }
  if (!password || password.length < 6) {
    return { success: false, message: 'Digite sua senha (mínimo 6 caracteres).' };
  }

  const settings = await fetchAuthProviderSettings(false);
  if (settings.loaded && !settings.email) {
    return {
      success: false,
      code: 'provider_disabled',
      message: 'A autenticação por E-mail está desativada no servidor (Lovable Cloud → Users → Auth Settings).',
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user || !data.session) {
      const translated = translateAuthError(error?.message || 'Credenciais inválidas.');
      return { success: false, message: translated.text, code: translated.code };
    }

    const mapped = mapSupabaseUser(data.user);
    return {
      success: true,
      user: mapped,
      message: 'Login realizado com sucesso!',
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const translated = translateAuthError(msg);
    return { success: false, message: translated.text, code: translated.code };
  }
}

/**
 * Cadastro REAL de nova conta com E-mail e Senha via Supabase Auth
 */
export async function signUpWithEmailPassword(
  email: string,
  password: string,
  fullName?: string
): Promise<AuthActionResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = fullName?.trim() || cleanEmail.split('@')[0];

  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return { success: false, message: 'Digite um endereço de e-mail válido.' };
  }
  if (!password || password.length < 8) {
    return {
      success: false,
      message: 'A senha deve ter no mínimo 8 caracteres com letras e números.',
    };
  }

  const settings = await fetchAuthProviderSettings(false);
  if (settings.loaded && !settings.email) {
    return {
      success: false,
      code: 'provider_disabled',
      message: 'O cadastro por E-mail está desativado no servidor (Lovable Cloud → Users → Auth Settings).',
    };
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: getSafeRedirectUrl(),
        data: {
          full_name: cleanName,
        },
      },
    });

    if (error) {
      const translated = translateAuthError(error.message);
      return { success: false, message: translated.text, code: translated.code };
    }

    if (data.user && !data.session) {
      return {
        success: true,
        needsConfirmation: true,
        code: 'needs_confirmation',
        message: `Cadastro iniciado! Enviamos um e-mail de confirmação real para ${cleanEmail}. Confirme na sua caixa de entrada para ativar sua conta.`,
      };
    }

    if (data.user && data.session) {
      const mapped = mapSupabaseUser(data.user);
      return {
        success: true,
        user: mapped,
        message: 'Conta criada e autenticada com sucesso!',
      };
    }

    return {
      success: false,
      message: 'Não foi possível concluir o cadastro. Verifique seu e-mail.',
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const translated = translateAuthError(msg);
    return { success: false, message: translated.text, code: translated.code };
  }
}

/**
 * Envia Link Mágico / Código OTP REAL para o e-mail via Supabase Auth
 */
export async function sendEmailOtp(email: string): Promise<AuthActionResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return {
      success: false,
      message: 'Por favor, digite um endereço de e-mail válido.',
    };
  }

  const settings = await fetchAuthProviderSettings(false);
  if (settings.loaded && !settings.email) {
    return {
      success: false,
      code: 'provider_disabled',
      message: 'O login por E-mail/Código está desativado no servidor (Lovable Cloud → Users → Auth Settings).',
    };
  }

  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        emailRedirectTo: getSafeRedirectUrl(),
        shouldCreateUser: true,
      },
    });

    if (error) {
      const translated = translateAuthError(error.message);
      return { success: false, message: translated.text, code: translated.code };
    }

    return {
      success: true,
      needsConfirmation: true,
      message: `Enviamos um código e um link de verificação real para ${cleanEmail}. Confira sua caixa de entrada e spam.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const translated = translateAuthError(msg);
    return { success: false, message: translated.text, code: translated.code };
  }
}

/**
 * Valida o código OTP REAL recebido por e-mail no Supabase Auth
 */
export async function verifyEmailOtp(email: string, token: string): Promise<AuthActionResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanToken = token.trim().replace(/\s+/g, '');

  if (!cleanToken || cleanToken.length < 6) {
    return {
      success: false,
      message: 'Digite o código de verificação enviado para o seu e-mail.',
    };
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });

    if (error || !data.user || !data.session) {
      const translated = translateAuthError(error?.message || 'Código inválido ou expirado.');
      return { success: false, message: translated.text, code: translated.code };
    }

    return {
      success: true,
      user: mapSupabaseUser(data.user),
      message: 'E-mail verificado! Acesso autenticado.',
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const translated = translateAuthError(msg);
    return { success: false, message: translated.text, code: translated.code };
  }
}

/**
 * Encerra a sessão real no Supabase
 */
export async function signOut(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignora falha de rede ao deslogar localmente
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(LEGACY_FAKE_STORAGE_KEY);
    } catch {}
    window.dispatchEvent(new Event('jogosdehoje_auth_change'));
  }
}

/**
 * Lê eventual mensagem de erro vinda de um retorno de redirect OAuth na URL
 */
function consumeOAuthUrlError(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashRaw = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hashParams = new URLSearchParams(hashRaw);

    const errDesc =
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error');

    if (errDesc) {
      // Limpa os parâmetros de erro da barra de endereço sem recarregar
      const cleanUrl = `${window.location.pathname}${
        searchParams.get('date') ? `?date=${encodeURIComponent(searchParams.get('date')!)}` : ''
      }`;
      window.history.replaceState({}, '', cleanUrl);
      return translateAuthError(errDesc).text;
    }
  } catch {}
  return null;
}

/**
 * Hook central de autenticação 100% REAL baseada em sessão verificada pelo Supabase Auth
 */
export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [oauthError, setOAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    // Garante eliminação imediata de qualquer sessão simulada antiga em localStorage
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(LEGACY_FAKE_STORAGE_KEY);
      } catch {}
      const urlErr = consumeOAuthUrlError();
      if (urlErr) setOAuthError(urlErr);
    }

    let isMounted = true;

    const applySession = (nextSession: Session | null) => {
      if (!isMounted) return;
      setSession(nextSession);
      if (nextSession?.user) {
        setUser(mapSupabaseUser(nextSession.user));
      } else {
        setUser(null);
      }
      setIsLoading(false);
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        applySession(data?.session ?? null);
      })
      .catch(() => {
        applySession(null);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      applySession(nextSession);
    });

    const handleManualChange = () => {
      supabase.auth.getSession().then(({ data }) => applySession(data?.session ?? null));
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('jogosdehoje_auth_change', handleManualChange);
    }

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
      if (typeof window !== 'undefined') {
        window.removeEventListener('jogosdehoje_auth_change', handleManualChange);
      }
    };
  }, []);

  // Executa ação pendente automaticamente quando a sessão real for confirmada (ex.: Magic Link / OTP / OAuth)
  useEffect(() => {
    if (user && pendingAction) {
      const actionToRun = pendingAction;
      setPendingAction(null);
      setIsAuthModalOpen(false);
      actionToRun();
    }
  }, [user, pendingAction]);

  const requireAuth = useCallback(
    (action: () => void) => {
      if (user && session?.access_token) {
        action();
      } else {
        setPendingAction(() => action);
        setIsAuthModalOpen(true);
      }
    },
    [user, session]
  );

  const handleAuthSuccess = useCallback(
    (newUser: UserProfile) => {
      setUser(newUser);
      setIsAuthModalOpen(false);
      if (pendingAction) {
        const actionToRun = pendingAction;
        setPendingAction(null);
        actionToRun();
      }
    },
    [pendingAction]
  );

  return {
    user,
    session,
    isLoading,
    isAuthenticated: Boolean(user && session?.access_token),
    isAdmin: Boolean(user && session?.access_token && isAuthorizedAdmin(user.email)),
    oauthError,
    clearOAuthError: () => setOAuthError(null),
    isAuthModalOpen,
    openAuthModal: () => setIsAuthModalOpen(true),
    closeAuthModal: () => {
      setIsAuthModalOpen(false);
      setPendingAction(null);
    },
    requireAuth,
    handleAuthSuccess,
    signOut,
  };
}
