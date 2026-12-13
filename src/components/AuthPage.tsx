import { FormEvent, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { DEMO_CREDENTIALS, startDemoSession } from '../services/demoAccount';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import { CUSTOM_LOGO_URL } from './Header';
import { LoginBenefitsBlock } from './LoginBenefitsBlock';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  contextMessage?: string | null;
  onSuccess: () => void;
  onDemoLogin: (demoUser: User) => void;
}

function translateAuthErrorEs(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o carpeta de spam.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Este correo ya está registrado. Intenta iniciar sesión.';
  }
  if (lower.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid format')) {
    return 'El formato del correo electrónico no es válido.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Demasiados intentos seguidos. Espera unos minutos e inténtalo nuevamente.';
  }
  if (lower.includes('provider is not enabled')) {
    return 'El acceso con Google aún no está habilitado en este proyecto.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Error de conexión. Verifica tu internet e inténtalo otra vez.';
  }
  return rawMessage;
}

export function AuthPage({
  initialMode = 'login',
  contextMessage,
  onSuccess,
  onDemoLogin,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [initialMode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim();
    if (
      mode === 'login' &&
      cleanEmail.toLowerCase() === DEMO_CREDENTIALS.email &&
      password === DEMO_CREDENTIALS.password
    ) {
      const demo = startDemoSession();
      onDemoLogin(demo);
      return;
    }

    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg(
        'El servicio de cuentas no está disponible temporalmente. Inténtalo más tarde.'
      );
      return;
    }

    if (!cleanEmail || password.length < 6) {
      setErrorMsg('Ingresa un correo válido y una contraseña de al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        onSuccess();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
          },
        });
        if (error) throw error;

        if (data.session) {
          onSuccess();
        } else {
          setSuccessMsg(
            'Cuenta creada. Revisa tu bandeja de entrada para confirmar tu correo e iniciar sesión.'
          );
        }
      }
    } catch (err) {
      const raw =
        err instanceof Error
          ? err.message
          : 'No pudimos completar la autenticación. Intenta de nuevo.';
      setErrorMsg(translateAuthErrorEs(raw));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg('El acceso con Google no está disponible temporalmente.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${window.location.pathname}`,
        },
      });
      if (error) throw error;
    } catch (err) {
      const raw =
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      setErrorMsg(translateAuthErrorEs(raw));
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="auth-page-heading"
      className="relative mx-auto flex min-h-[calc(100vh-140px)] max-w-[1160px] items-center px-4 pt-24 pb-14 sm:px-6 lg:px-10"
    >
      {/* Brillo ambiental sutil estilo Tenkai Vault sin recuadros */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-12 mx-auto h-72 max-w-2xl rounded-full bg-[#7C3AED]/12 blur-[110px]"
      />

      <div className="relative grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,430px)_1fr] lg:gap-16">
        {/* Columna Izquierda: Acceso directo y limpio sobre el lienzo oscuro */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="w-full"
        >
          <div className="mb-6 flex items-center gap-2.5">
            {CUSTOM_LOGO_URL.trim() !== '' && (
              <img
                src={CUSTOM_LOGO_URL}
                alt="Logo de Tenkai Radar"
                referrerPolicy="no-referrer"
                className="h-8 w-auto shrink-0 object-contain rounded-none"
              />
            )}
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              Tenkai <span className="text-[#9333EA]">Radar</span>
            </span>
          </div>

          <h1
            id="auth-page-heading"
            className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
          >
            {mode === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400">
            {mode === 'login'
              ? 'Accede a tu seguimiento de estrenos, valoraciones y encuestas.'
              : 'Regístrate gratis y sincroniza tu radar anime en cualquier dispositivo.'}
          </p>

          {contextMessage && (
            <p className="mt-4 rounded-xl bg-[#9333EA]/12 px-3.5 py-2.5 text-xs sm:text-sm text-purple-200">
              {contextMessage}
            </p>
          )}

          {/* Selector minimalista con línea inferior */}
          <div
            role="tablist"
            aria-label="Modo de acceso"
            className="mt-6 flex items-center gap-6 border-b border-white/[0.08]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`relative pb-3 text-sm font-semibold transition-colors ${
                mode === 'login' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Iniciar sesión
              {mode === 'login' && (
                <motion.span
                  layoutId="auth-mode-indicator"
                  className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#9333EA]"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`relative pb-3 text-sm font-semibold transition-colors ${
                mode === 'register' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Registrarse
              {mode === 'register' && (
                <motion.span
                  layoutId="auth-mode-indicator"
                  className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#9333EA]"
                />
              )}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="auth-page-email"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Correo electrónico
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#121319] px-3.5 transition-colors focus-within:border-[#9333EA] focus-within:bg-[#16171F]">
                <Mail className="h-4 w-4 shrink-0 text-zinc-500" />
                <input
                  id="auth-page-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="min-h-[48px] w-full bg-transparent text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-page-password"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Contraseña
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#121319] px-3.5 transition-colors focus-within:border-[#9333EA] focus-within:bg-[#16171F]">
                <Lock className="h-4 w-4 shrink-0 text-zinc-500" />
                <input
                  id="auth-page-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="min-h-[48px] w-full bg-transparent text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-500/12 p-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 rounded-xl bg-emerald-500/12 p-3 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-5 text-sm font-semibold text-white shadow-lg shadow-[#7C3AED]/20 transition-colors hover:bg-[#9333EA] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === 'login' ? 'Entrar a Tenkai Radar' : 'Crear mi cuenta'}</span>
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[11px] font-medium text-zinc-500">o continúa con</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.09] bg-white/[0.03] px-4 text-sm font-semibold text-white transition-colors hover:border-white/[0.18] hover:bg-white/[0.07] disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12Z"
              />
            </svg>
            <span>Continuar con Google</span>
          </button>

          {/* Acceso directo a Cuenta de Demostración */}
          <div className="mt-5 space-y-2.5 border-t border-white/[0.08] pt-5">
            <button
              type="button"
              disabled={loading}
              onClick={() => onDemoLogin(startDemoSession())}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#9333EA]/50 bg-[#7C3AED]/12 px-4 text-sm font-semibold text-[#E9D5FF] transition-colors hover:border-[#9333EA] hover:bg-[#7C3AED]/25 hover:text-white disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#C084FC]" />
              <span>Entrar con cuenta de demostración</span>
            </button>
            <p className="text-center font-mono text-[11px] text-zinc-500">
              Demo: {DEMO_CREDENTIALS.email} · {DEMO_CREDENTIALS.password}
            </p>
          </div>
        </motion.div>

        {/* Columna Derecha: Ventajas abiertas sin recuadros y animadas al cargar */}
        <div className="border-t border-white/[0.08] pt-10 lg:border-t-0 lg:border-l lg:border-white/[0.08] lg:pt-0 lg:pl-14">
          <LoginBenefitsBlock variant="modal" />
        </div>
      </div>
    </section>
  );
}
