import { useState, useEffect } from 'react';
import {
  X,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  UserPlus,
  LogIn,
  AlertTriangle,
} from 'lucide-react';
import {
  UserProfile,
  AuthProviderSettings,
  fetchAuthProviderSettings,
  signInWithSocial,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  sendEmailOtp,
  verifyEmailOtp,
} from '../lib/auth';

interface AuthFormContentProps {
  onSuccess?: (user: UserProfile) => void;
  title?: string;
  subtitle?: string;
  initialError?: string | null;
}

type AuthStep = 'methods' | 'email';
type EmailTabMode = 'signin' | 'signup' | 'otp';

/**
 * Formulário reutilizável de autenticação 100% REAL via Supabase Auth
 * (Google OAuth, Apple OAuth, Microsoft OAuth, E-mail + Senha, Cadastro e OTP/Link Mágico)
 */
export function AuthFormContent({
  onSuccess,
  title = 'Entre com sua Conta Real',
  subtitle = 'Autenticação obrigatória para salvar preferências e receber alertas no seu celular.',
  initialError = null,
}: AuthFormContentProps) {
  const [step, setStep] = useState<AuthStep>('methods');
  const [emailMode, setEmailMode] = useState<EmailTabMode>('signin');
  const [selectedProvider, setSelectedProvider] = useState<'google' | 'microsoft' | 'apple' | null>(null);

  const [fullName, setFullName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success' | 'info' | 'warning';
    text: string;
  } | null>(initialError ? { type: 'error', text: initialError } : null);
  const [isLoading, setIsLoading] = useState(false);
  const [providerSettings, setProviderSettings] = useState<AuthProviderSettings | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetchAuthProviderSettings(true).then((settings) => {
      if (isMounted) setProviderSettings(settings);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (initialError) {
      setFeedback({ type: 'error', text: initialError });
    }
  }, [initialError]);

  const noProvidersEnabledOnServer = Boolean(
    providerSettings?.loaded &&
      !providerSettings.google &&
      !providerSettings.apple &&
      !providerSettings.microsoft &&
      !providerSettings.email
  );

  // OAuth Real (Google, Apple, Microsoft/Azure) via Supabase Auth
  const handleRealOAuth = async (provider: 'google' | 'microsoft' | 'apple') => {
    setSelectedProvider(provider);
    setIsLoading(true);
    const label = provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : 'Microsoft';
    setFeedback({ type: 'info', text: `Iniciando autenticação oficial ${label}...` });

    try {
      const res = await signInWithSocial(provider);
      if (res.success) {
        setFeedback({ type: 'info', text: res.message });
        // Quando o redirecionamento ocorrer, a página navegará para o provedor oficial
      } else {
        setFeedback({
          type: res.code === 'provider_disabled' ? 'warning' : 'error',
          text: res.message,
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: `Falha ao iniciar autenticação real com ${label}. Tente novamente.`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Submissão do formulário de E-mail real
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setFeedback({ type: 'error', text: 'Informe um endereço de e-mail válido.' });
      return;
    }

    setIsLoading(true);
    try {
      if (emailMode === 'signin') {
        const res = await signInWithEmailPassword(cleanEmail, passwordInput);
        if (res.success && res.user) {
          setFeedback({ type: 'success', text: res.message });
          setTimeout(() => onSuccess?.(res.user!), 400);
        } else {
          setFeedback({
            type: res.code === 'provider_disabled' ? 'warning' : 'error',
            text: res.message,
          });
        }
      } else if (emailMode === 'signup') {
        const res = await signUpWithEmailPassword(cleanEmail, passwordInput, fullName);
        if (res.success && res.user) {
          setFeedback({ type: 'success', text: res.message });
          setTimeout(() => onSuccess?.(res.user!), 400);
        } else if (res.success && res.needsConfirmation) {
          setFeedback({ type: 'success', text: res.message });
        } else {
          setFeedback({
            type: res.code === 'provider_disabled' ? 'warning' : 'error',
            text: res.message,
          });
        }
      } else if (emailMode === 'otp') {
        if (!otpSent) {
          const res = await sendEmailOtp(cleanEmail);
          if (res.success) {
            setOtpSent(true);
            setFeedback({ type: 'success', text: res.message });
          } else {
            setFeedback({
              type: res.code === 'provider_disabled' ? 'warning' : 'error',
              text: res.message,
            });
          }
        } else {
          const res = await verifyEmailOtp(cleanEmail, otpCode);
          if (res.success && res.user) {
            setFeedback({ type: 'success', text: res.message });
            setTimeout(() => onSuccess?.(res.user!), 400);
          } else {
            setFeedback({ type: 'error', text: res.message });
          }
        }
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de comunicação com o servidor de autenticação.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center space-y-1 pt-1">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30">
          <Lock className="h-5 w-5" />
        </div>
        <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight">
          {step === 'email' ? 'Autenticação Real por E-mail' : title}
        </h3>
        <p className="text-xs text-muted-foreground max-w-xs mx-auto">
          {step === 'email'
            ? 'Entre com sua conta real verificada ou crie seu acesso.'
            : subtitle}
        </p>
      </div>

      {/* Aviso transparente quando o servidor Lovable Cloud ainda está com provedores desligados */}
      {noProvidersEnabledOnServer && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-left text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
          <p className="font-extrabold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
            <span>Provedores OAuth/E-mail desativados no servidor</span>
          </p>
          <p className="leading-relaxed opacity-90">
            Todos os provedores de login estão desligados nas configurações do{' '}
            <strong>Lovable Cloud</strong> (<strong>Cloud → Users → Auth Settings</strong>). Ative
            Google, Apple, Microsoft ou E-mail lá no painel para liberar o login com contas reais.
          </p>
        </div>
      )}

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`rounded-xl p-3 text-xs font-semibold flex items-start gap-2 text-left ${
            feedback.type === 'error'
              ? 'bg-destructive/15 text-destructive border border-destructive/30'
              : feedback.type === 'warning'
              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35'
              : feedback.type === 'success'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              : 'bg-primary/15 text-primary border border-primary/30'
          }`}
        >
          {feedback.type === 'error' && <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
          {feedback.type === 'warning' && <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />}
          {feedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />}
          {feedback.type === 'info' && <Loader2 className="h-4 w-4 shrink-0 animate-spin mt-0.5" />}
          <span className="leading-relaxed">{feedback.text}</span>
        </div>
      )}

      {/* STEP 1: Provedores OAuth Reais + Opção de E-mail */}
      {step === 'methods' && (
        <div className="space-y-3.5">
          <div className="space-y-2">
            {/* Google OAuth Real */}
            <button
              type="button"
              onClick={() => handleRealOAuth('google')}
              disabled={isLoading}
              className="w-full flex items-center justify-between rounded-2xl border border-border bg-background py-2.5 px-4 text-xs font-extrabold text-foreground hover:bg-muted/80 hover:border-foreground/30 transition shadow-sm cursor-pointer disabled:opacity-50"
            >
              <span className="flex items-center gap-3">
                {isLoading && selectedProvider === 'google' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                )}
                <span>Continuar com Google</span>
              </span>
              {providerSettings?.loaded && !providerSettings.google && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
                  Desativado no Cloud
                </span>
              )}
            </button>

            {/* Apple OAuth Real */}
            <button
              type="button"
              onClick={() => handleRealOAuth('apple')}
              disabled={isLoading}
              className="w-full flex items-center justify-between rounded-2xl border border-border bg-background py-2.5 px-4 text-xs font-extrabold text-foreground hover:bg-muted/80 hover:border-foreground/30 transition shadow-sm cursor-pointer disabled:opacity-50"
            >
              <span className="flex items-center gap-3">
                {isLoading && selectedProvider === 'apple' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.84c.64-.78 1.08-1.87.96-2.96-.93.04-2.06.62-2.72 1.4-.58.67-1.09 1.77-.95 2.84 1.04.08 2.1-.53 2.71-1.28" />
                  </svg>
                )}
                <span>Continuar com Apple</span>
              </span>
              {providerSettings?.loaded && !providerSettings.apple && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
                  Desativado no Cloud
                </span>
              )}
            </button>

            {/* Microsoft OAuth Real */}
            <button
              type="button"
              onClick={() => handleRealOAuth('microsoft')}
              disabled={isLoading}
              className="w-full flex items-center justify-between rounded-2xl border border-border bg-background py-2.5 px-4 text-xs font-extrabold text-foreground hover:bg-muted/80 hover:border-foreground/30 transition shadow-sm cursor-pointer disabled:opacity-50"
            >
              <span className="flex items-center gap-3">
                {isLoading && selectedProvider === 'microsoft' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24">
                    <path fill="#f25022" d="M1 1h10v10H1z" />
                    <path fill="#00a4ef" d="M1 13h10v10H1z" />
                    <path fill="#7fba00" d="M13 1h10v10H13z" />
                    <path fill="#ffb900" d="M13 13h10v10H13z" />
                  </svg>
                )}
                <span>Continuar com Microsoft</span>
              </span>
              {providerSettings?.loaded && !providerSettings.microsoft && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
                  Desativado no Cloud
                </span>
              )}
            </button>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-border w-full" />
            <span className="bg-card px-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider shrink-0">
              ou acesse por e-mail verificado
            </span>
            <div className="border-t border-border w-full" />
          </div>

          <button
            type="button"
            onClick={() => {
              setStep('email');
              setFeedback(null);
            }}
            className="w-full flex items-center justify-between rounded-2xl border border-border bg-muted/60 hover:bg-muted py-2.5 px-4 text-xs font-bold text-foreground transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" />
              <span>Entrar ou Criar Conta com E-mail</span>
            </span>
            {providerSettings?.loaded && !providerSettings.email && (
              <span className="rounded-md bg-background px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
                Desativado no Cloud
              </span>
            )}
          </button>

          <p className="text-[11px] text-center text-muted-foreground flex items-center justify-center gap-1.5 pt-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span>Autenticação verificada pelo servidor. Somente contas reais.</span>
          </p>
        </div>
      )}

      {/* STEP 2: Fluxo Real por E-mail (Entrar com Senha / Criar Conta / Código OTP) */}
      {step === 'email' && (
        <div className="space-y-3.5 text-left">
          <button
            type="button"
            onClick={() => {
              setStep('methods');
              setFeedback(null);
              setOtpSent(false);
              setOtpCode('');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Voltar às opções
          </button>

          {/* Sub-abas: Entrar | Criar Conta | Código no E-mail */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-muted/70 border border-border">
            <button
              type="button"
              onClick={() => {
                setEmailMode('signin');
                setFeedback(null);
                setOtpSent(false);
              }}
              className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                emailMode === 'signin'
                  ? 'bg-card text-foreground shadow-sm border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LogIn className="h-3 w-3" />
              <span>Entrar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEmailMode('signup');
                setFeedback(null);
                setOtpSent(false);
              }}
              className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                emailMode === 'signup'
                  ? 'bg-card text-foreground shadow-sm border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <UserPlus className="h-3 w-3" />
              <span>Criar Conta</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEmailMode('otp');
                setFeedback(null);
                setOtpSent(false);
                setOtpCode('');
              }}
              className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                emailMode === 'otp'
                  ? 'bg-card text-foreground shadow-sm border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <KeyRound className="h-3 w-3" />
              <span>Código/Link</span>
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {emailMode === 'signup' && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Seu Nome</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Como quer ser chamado"
                  className="w-full rounded-2xl border border-border bg-background py-2.5 px-3.5 text-xs font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">E-mail real</label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="seuemail@exemplo.com"
                disabled={emailMode === 'otp' && otpSent}
                className="w-full rounded-2xl border border-border bg-background py-2.5 px-3.5 text-xs font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
                autoFocus
                required
              />
            </div>

            {(emailMode === 'signin' || emailMode === 'signup') && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">
                  {emailMode === 'signup' ? 'Crie uma senha forte (mín. 8 caracteres)' : 'Sua senha'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    minLength={emailMode === 'signup' ? 8 : 6}
                    className="w-full rounded-2xl border border-border bg-background py-2.5 pl-3.5 pr-10 text-xs font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {emailMode === 'otp' && otpSent && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">
                  Código de 6 dígitos enviado para {emailInput}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Digite o código recebido no e-mail"
                  className="w-full rounded-2xl border border-border bg-background py-2.5 px-3.5 text-sm font-mono font-bold tracking-widest text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setFeedback(null);
                  }}
                  className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  Alterar e-mail ou reenviar código
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-2xl bg-primary py-3 text-xs font-extrabold text-primary-foreground shadow-md hover:opacity-95 transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verificando no servidor...</span>
                </>
              ) : emailMode === 'signin' ? (
                <span>Entrar com E-mail e Senha</span>
              ) : emailMode === 'signup' ? (
                <span>Criar Conta Real</span>
              ) : otpSent ? (
                <span>Confirmar Código Recebido</span>
              ) : (
                <span>Enviar Código / Link de Acesso</span>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: UserProfile) => void;
  title?: string;
  subtitle?: string;
  initialError?: string | null;
}

export function AuthModal({
  isOpen,
  onClose,
  onSuccess,
  title = 'Entre com sua Conta Real',
  subtitle = 'Autenticação obrigatória para salvar preferências e receber alertas no celular.',
  initialError = null,
}: AuthModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md p-3 sm:p-4 flex min-h-screen items-center justify-center animate-in fade-in"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md my-auto rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 max-h-[92vh] overflow-y-auto text-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" />
        </button>

        <AuthFormContent
          onSuccess={(user) => {
            onSuccess?.(user);
            onClose();
          }}
          title={title}
          subtitle={subtitle}
          initialError={initialError}
        />
      </div>
    </div>
  );
}
