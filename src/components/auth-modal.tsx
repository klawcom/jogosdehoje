import { useEffect, useRef, useState } from 'react';
import { X, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { ModalPortal } from './ui/modal-portal';
import { signInWithSocial, useAuth, type UserProfile } from '../lib/auth';
import { SOCIAL_PROVIDERS, type SocialProvider } from '../lib/auth-policy';

interface AuthFormContentProps {
  onSuccess?: ((user: UserProfile) => void) | undefined;
  title?: string | undefined;
  subtitle?: string | undefined;
  initialError?: string | null | undefined;
}

const labels: Record<SocialProvider, string> = {
  google: 'Google',
  microsoft: 'Microsoft',
  apple: 'Apple',
};

function ProviderLogo({ provider }: { provider: SocialProvider }) {
  if (provider === 'apple') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="fill-current">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.84c.64-.78 1.08-1.87.96-2.96-.93.04-2.06.62-2.72 1.4-.58.67-1.09 1.77-.95 2.84 1.04.08 2.1-.53 2.71-1.28" />
      </svg>
    );
  }
  if (provider === 'microsoft') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path fill="#f25022" d="M1 1h10v10H1z" />
        <path fill="#00a4ef" d="M1 13h10v10H1z" />
        <path fill="#7fba00" d="M13 1h10v10H13z" />
        <path fill="#ffb900" d="M13 13h10v10H13z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthFormContent({
  onSuccess,
  title = 'Entre na sua conta',
  subtitle = 'Seus jogos, notificações e alertas com segurança.',
  initialError = null,
}: AuthFormContentProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(initialError);

  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const wasAuthenticatedRef = useRef(Boolean(user));

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    const isNowAuth = Boolean(user);
    if (isNowAuth && !wasAuthenticatedRef.current && user) {
      onSuccessRef.current?.(user);
    }
    wasAuthenticatedRef.current = isNowAuth;
  }, [user]);

  const login = async (provider: SocialProvider) => {
    setLoading(provider);
    setError(null);
    const result = await signInWithSocial(provider);
    if (!result.success) {
      setError(result.message);
    } else if (result.user) {
      onSuccessRef.current?.(result.user);
    }
    setLoading(null);
  };

  return (
    <div className="space-y-5 pt-2">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary ring-1 ring-primary/30">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-extrabold tracking-tight text-foreground">{title}</h3>
        <p className="text-xs sm:text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="space-y-2.5">
        {SOCIAL_PROVIDERS.map((provider) => (
          <Button
            key={provider}
            type="button"
            variant={provider === 'apple' ? 'apple' : 'social'}
            disabled={loading !== null}
            className="h-11 w-full rounded-xl gap-2.5 px-4 text-sm font-semibold shadow-sm transition cursor-pointer [&_svg]:size-[18px]"
            onClick={() => void login(provider)}
          >
            {loading === provider ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <ProviderLogo provider={provider} />
            )}
            <span>Continuar com {labels[provider]}</span>
          </Button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface AuthModalProps extends AuthFormContentProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose, onSuccess, ...formProps }: AuthModalProps) {
  if (!isOpen) return null;

  return (
    <ModalPortal onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Entrar na conta"
        className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm animate-in fade-in"
        onClick={onClose}
      >
        <div
          className="relative my-auto w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-foreground shadow-2xl ring-1 ring-border animate-in zoom-in-95 max-h-[90dvh] overflow-y-auto"
          onClick={(event) => event.stopPropagation()}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Fechar login"
            className="absolute right-2.5 top-2.5 rounded-full cursor-pointer"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
          <AuthFormContent
            {...formProps}
            onSuccess={(user) => {
              onSuccess?.(user);
              onClose();
            }}
          />
        </div>
      </div>
    </ModalPortal>
  );
}
