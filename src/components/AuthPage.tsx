import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import { CUSTOM_LOGO_URL } from './Header';
import { LoginBenefitsBlock } from './LoginBenefitsBlock';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  contextMessage?: string | null;
  onSuccess: () => void;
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
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [initialMode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg(
        'El servicio de cuentas no está disponible temporalmente. Inténtalo más tarde.'
      );
      return;
    }

    const cleanEmail = email.trim();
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
      className="mx-auto flex min-h-[calc(100vh-140px)] max-w-[1280px] items-center px-4 pt-24 pb-12 sm:px-6 lg:px-10"
    >
      <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12 items-stretch">
        {/* Columna Izquierda: Formulario limpio de Iniciar Sesión / Crear Cuenta con Supabase */}
        <div className="flex flex-col justify-center rounded-2xl border border-[#27272A] bg-[#141519] p-6 sm:p-8 lg:p-10 shadow-2xl shadow-black/60">
          <div className="mb-5 flex items-center gap-2.5">
            {CUSTOM_LOGO_URL.trim() !== '' && (
              <img
                src={CUSTOM_LOGO_URL}
                alt="Logo de Tenkai Radar"
                referrerPolicy="no-referrer"
                className="h-8 w-auto shrink-0 object-contain rounded-none"
              />
            )}
            <span className="font-display text-lg font-extrabold text-white">
              Tenkai <span className="text-[#9333EA]">Radar</span>
            </span>
          </div>

          <h1
            id="auth-page-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
          >
            {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </h1>

          {contextMessage && (
            <p className="mt-3 rounded-xl border border-[#9333EA]/40 bg-[#9333EA]/10 px-3.5 py-2.5 text-xs sm:text-sm text-purple-200">
              {contextMessage}
            </p>
          )}

          {/* Alternador Iniciar sesión / Registrarse */}
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[#27272A] bg-[#08080A] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Registrarse
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="auth-page-email"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Correo electrónico
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#27272A] bg-[#08080A] px-3.5 focus-within:border-[#9333EA]">
                <Mail className="h-4 w-4 shrink-0 text-zinc-500" />
                <input
                  id="auth-page-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="min-h-[46px] w-full bg-transparent text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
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
              <div className="flex items-center gap-2.5 rounded-xl border border-[#27272A] bg-[#08080A] px-3.5 focus-within:border-[#9333EA]">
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
                  className="min-h-[46px] w-full bg-transparent text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#9333EA] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === 'login' ? 'Entrar a Tenkai Radar' : 'Crear mi cuenta'}</span>
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#27272A]" />
            <span className="text-[11px] font-medium text-zinc-500">o continúa con</span>
            <div className="h-px flex-1 bg-[#27272A]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#27272A] bg-[#08080A] px-4 text-sm font-semibold text-white transition-colors hover:border-zinc-500 hover:bg-[#1b1d24] disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12Z"
              />
            </svg>
            <span>Continuar con Google</span>
          </button>
        </div>

        {/* Columna Derecha: Bloque motivacional oscuro estilo Tenkai Vault */}
        <div className="flex flex-col justify-center rounded-2xl border border-[#27272A] bg-[#141519]/70 p-6 sm:p-8 lg:p-10">
          <LoginBenefitsBlock variant="modal" />
        </div>
      </div>
    </section>
  );
}
