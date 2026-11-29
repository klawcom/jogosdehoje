import { useEffect, useState } from 'react';
import { X, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { signInWithSocial, useAuth, type UserProfile } from '../lib/auth';
import { SOCIAL_PROVIDERS, type SocialProvider } from '../lib/auth-policy';

interface AuthFormContentProps {
  onSuccess?: ((user: UserProfile) => void) | undefined;
  title?: string | undefined;
  subtitle?: string | undefined;
  initialError?: string | null | undefined;
}
const labels = { google: 'Google', microsoft: 'Microsoft', apple: 'Apple' };
function ProviderLogo({ provider }: { provider: SocialProvider }) {
  if (provider === 'apple') return null;
  if (provider === 'microsoft') return <svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#f25022" d="M1 1h10v10H1z"/><path fill="#00a4ef" d="M1 13h10v10H1z"/><path fill="#7fba00" d="M13 1h10v10H13z"/><path fill="#ffb900" d="M13 13h10v10H13z"/></svg>;
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}
export function AuthFormContent({ onSuccess, title = 'Entre na sua conta', subtitle = 'Seus jogos, notificações e alertas.', initialError = null }: AuthFormContentProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  useEffect(() => { if (user) onSuccess?.(user); }, [user, onSuccess]);
  const login = async (provider: SocialProvider) => {
    setLoading(provider); setError(null);
    const result = await signInWithSocial(provider);
    if (!result.success) setError(result.message);
    if (result.user) onSuccess?.(result.user);
    setLoading(null);
  };
  return <div className="space-y-5 pt-3">
    <div className="space-y-2 text-center"><ShieldCheck className="mx-auto h-7 w-7 text-primary"/><h3 className="text-lg font-bold text-foreground">{title}</h3><p className="text-sm text-muted-foreground">{subtitle}</p></div>
    <div className="space-y-3">{SOCIAL_PROVIDERS.map((provider) => <Button key={provider} variant={provider === 'apple' ? 'apple' : 'social'} disabled={loading !== null} className="h-11 w-full gap-2.5 px-3 [&_svg]:size-[18px]" onClick={() => void login(provider)}>
      {loading === provider ? <Loader2 aria-hidden="true" className="animate-spin"/> : <ProviderLogo provider={provider}/>}
      Continuar com {labels[provider]}
    </Button>)}</div>
    {error && <p role="alert" className="flex gap-2 text-sm text-destructive"><AlertCircle className="h-4 w-4 shrink-0"/>{error}</p>}
  </div>;
}
interface AuthModalProps extends AuthFormContentProps { isOpen: boolean; onClose: () => void }
export function AuthModal({ isOpen, onClose, onSuccess, ...formProps }: AuthModalProps) {
  if (!isOpen) return null;
  return <div role="dialog" aria-modal="true" aria-label="Entrar na conta" className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4" onClick={onClose}>
    <div className="relative w-full max-w-sm rounded-lg border border-border bg-card p-6 text-foreground" onClick={(event) => event.stopPropagation()}>
      <Button variant="ghost" size="icon" aria-label="Fechar login" className="absolute right-2 top-2" onClick={onClose}><X/></Button>
      <AuthFormContent {...formProps} onSuccess={(user) => { onSuccess?.(user); onClose(); }}/>
    </div>
  </div>;
}
