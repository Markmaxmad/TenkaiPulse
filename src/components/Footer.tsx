import { useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { ExternalLink, Scale, ShieldCheck, X } from 'lucide-react';
import { TENKAI_VAULT_BASE_URL } from '../data/seriesCatalog';
import { NavFilterMode } from '../types/series';
import { CUSTOM_LOGO_URL } from './Header';

type LegalDocId = 'aviso-legal' | 'privacidad' | 'terminos' | 'fuentes';

interface LegalDoc {
  id: LegalDocId;
  title: string;
  paragraphs: string[];
}

const LEGAL_DOCS: Record<LegalDocId, LegalDoc> = {
  'aviso-legal': {
    id: 'aviso-legal',
    title: 'Aviso Legal y Propiedad Intelectual',
    paragraphs: [
      'Tenkai Radar es una plataforma editorial informativa independiente dedicada al seguimiento de calendarios de emisión de anime y guías de lectura hacia el manga.',
      'Todas las marcas comerciales, logotipos de plataformas de streaming, ilustraciones, portadas, sinopsis y títulos pertenecen exclusivamente a sus respectivos autores, editoriales, comités de producción y titulares de derechos.',
      'Tenkai Radar no aloja, reproduce ni distribuye episodios de anime, archivos de video protegidos ni capítulos escaneados de manga.',
    ],
  },
  privacidad: {
    id: 'privacidad',
    title: 'Política de Privacidad y Almacenamiento Local',
    paragraphs: [
      'Tenkai Radar respeta tu privacidad: solo almacenamos tus listas, valoraciones, reseñas y aportes si decides iniciar sesión voluntariamente en tu cuenta.',
      'La aplicación utiliza el almacenamiento local de tu navegador (localStorage) para recordar tu preferencia del modo "Sin Spoilers" y guardar una caché temporal de 15 minutos con el fin de acelerar la carga de horarios y portadas.',
      'Puedes borrar estos datos locales o eliminar tus valoraciones en cualquier momento.',
    ],
  },
  terminos: {
    id: 'terminos',
    title: 'Términos de Uso',
    paragraphs: [
      'La información de horarios, cuentas regresivas, equivalencias de tomos y guías de relleno se ofrece únicamente con fines informativos y de consulta personal.',
      'Las fechas y horas de emisión se calculan automáticamente en tu zona horaria local a partir de datos públicos y pueden sufrir cambios o retrasos oficiales por parte de los estudios o televisoras japonesas.',
      'La disponibilidad oficial en plataformas de streaming puede variar según tu país o región.',
    ],
  },
  fuentes: {
    id: 'fuentes',
    title: 'Fuentes de Datos y Proyecto Hermano',
    paragraphs: [
      'Los estados de emisión, calendarios semanales, relaciones cronológicas, disponibilidad informativa en plataformas y portadas se sincronizan en tiempo real mediante la API pública GraphQL de AniList.',
      'Los titulares de noticias se obtienen de fuentes RSS públicas especializadas en la industria del anime y manga.',
      'Tenkai Radar forma parte del ecosistema junto a su proyecto hermano Tenkai Vault, al que enlaza desde las guías de tomos para facilitar la búsqueda y comparación de ediciones físicas.',
    ],
  },
};

interface FooterProps {
  user: User | null;
  spoilerFreeMode: boolean;
  onToggleSpoilerFree: () => void;
  onSelectNavMode: (mode: NavFilterMode) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenContribute: () => void;
}

export function Footer({
  user,
  spoilerFreeMode,
  onToggleSpoilerFree,
  onSelectNavMode,
  onOpenAuth,
  onOpenContribute,
}: FooterProps) {
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocId | null>(null);

  useEffect(() => {
    if (!activeLegalDoc) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveLegalDoc(null);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [activeLegalDoc]);

  const currentDoc = activeLegalDoc ? LEGAL_DOCS[activeLegalDoc] : null;

  const navigateAndScroll = (mode: NavFilterMode) => {
    onSelectNavMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <footer className="border-t border-zinc-800 bg-[#0F0F13] pt-10 pb-9">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          {/* Fila Superior: CTA de inicio de sesión + Dos tarjetas oscuras */}
          <div className="space-y-6">
            {!user && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#7C3AED] px-7 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/20 transition-colors hover:bg-[#9333EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
                >
                  Inicia sesión para obtener más acceso
                </button>
              </div>
            )}

            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2">
              {/* Tarjeta Izquierda: Redes Sociales */}
              <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#141519] p-4 sm:p-5 text-center">
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Sigue a Tenkai en redes
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Resúmenes, estrenos y guías de lectura por Markmax
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  {/* YouTube (markmax) */}
                  <a
                    href="https://www.youtube.com/@markmax"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube de Markmax"
                    title="YouTube (markmax)"
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-800 bg-[#0F0F13] px-3 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current text-rose-500" aria-hidden="true">
                      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                    </svg>
                    <span>markmax</span>
                  </a>

                  {/* TikTok */}
                  <a
                    href="https://www.tiktok.com/@markmax"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok de Tenkai"
                    title="TikTok"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-[#0F0F13] text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3Z" />
                    </svg>
                  </a>

                  {/* Facebook */}
                  <a
                    href="https://www.facebook.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook de Tenkai"
                    title="Facebook"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-[#0F0F13] text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.4 0-4.1 1.5-4.1 4.2V11H7.5v3h2.7v8h3.3Z" />
                    </svg>
                  </a>

                  {/* Instagram */}
                  <a
                    href="https://www.instagram.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram de Tenkai"
                    title="Instagram"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-[#0F0F13] text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm9.75 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
                    </svg>
                  </a>
                </div>
              </div>

              {/* Tarjeta Derecha: Ecosistema Tenkai Vault */}
              <a
                href={TENKAI_VAULT_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-[#141519] p-4 sm:p-5 transition-colors hover:border-[#9333EA]/70 hover:bg-[#191822]"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#C084FC]">
                    Ecosistema Tenkai
                  </p>
                  <p className="font-display text-sm sm:text-base font-bold text-white group-hover:text-[#E9D5FF]">
                    Tenkai Vault
                  </p>
                  <p className="text-xs text-zinc-400">
                    Compara precios y compra tus tomos físicos
                  </p>
                </div>

                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#9333EA]/40 bg-[#7C3AED]/15 text-[#C084FC] transition-colors group-hover:bg-[#7C3AED] group-hover:text-white">
                  <ExternalLink className="h-4 w-4" />
                </span>
              </a>
            </div>
          </div>

          {/* Fila Central: Enlaces de navegación en 2 filas centradas estilo IMDb */}
          <nav aria-label="Navegación del pie de página" className="space-y-3 border-t border-zinc-800/80 pt-7 text-center">
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-zinc-300">
              <button
                type="button"
                onClick={() => navigateAndScroll('inicio')}
                className="transition-colors hover:text-white"
              >
                Inicio
              </button>
              <button
                type="button"
                onClick={() => navigateAndScroll('en-emision')}
                className="transition-colors hover:text-white"
              >
                En Emisión (Radar)
              </button>
              <button
                type="button"
                onClick={() => navigateAndScroll('calendario')}
                className="transition-colors hover:text-white"
              >
                Calendario Semanal
              </button>
              <button
                type="button"
                onClick={() => navigateAndScroll('directorio-az')}
                className="transition-colors hover:text-white"
              >
                Directorio A-Z
              </button>
              <button
                type="button"
                onClick={() => navigateAndScroll('votaciones')}
                className="transition-colors hover:text-white"
              >
                Votaciones
              </button>
              <button
                type="button"
                onClick={() => navigateAndScroll('guias-manga')}
                className="transition-colors hover:text-white"
              >
                Guías Sin Relleno
              </button>
              <a
                href={TENKAI_VAULT_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#C084FC] transition-colors hover:text-white"
              >
                <span>Tenkai Vault (Tienda Manga)</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm text-zinc-400">
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onOpenAuth('login');
                  } else {
                    navigateAndScroll('mi-lista');
                  }
                }}
                className="transition-colors hover:text-white"
              >
                Mi Lista de Seguimiento
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onOpenAuth('login');
                  } else {
                    navigateAndScroll('mis-valoraciones');
                  }
                }}
                className="transition-colors hover:text-white"
              >
                Mis Valoraciones
              </button>
              <button
                type="button"
                onClick={onOpenContribute}
                className="transition-colors hover:text-white"
              >
                Contribuye a Tenkai Radar
              </button>
              <button
                type="button"
                onClick={onToggleSpoilerFree}
                className="transition-colors hover:text-white"
              >
                Modo Sin Spoilers ({spoilerFreeMode ? 'Activo' : 'Desactivado'})
              </button>
              <button
                type="button"
                onClick={() => (user ? navigateAndScroll('mi-lista') : onOpenAuth('login'))}
                className="transition-colors hover:text-white"
              >
                {user ? 'Mi Cuenta' : 'Iniciar Sesión'}
              </button>
            </div>

            {/* Enlaces legales discretos */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-2 text-[11px] text-zinc-500">
              <button
                type="button"
                onClick={() => setActiveLegalDoc('aviso-legal')}
                className="transition-colors hover:text-zinc-300"
              >
                Aviso Legal
              </button>
              <span aria-hidden="true">•</span>
              <button
                type="button"
                onClick={() => setActiveLegalDoc('privacidad')}
                className="transition-colors hover:text-zinc-300"
              >
                Privacidad
              </button>
              <span aria-hidden="true">•</span>
              <button
                type="button"
                onClick={() => setActiveLegalDoc('terminos')}
                className="transition-colors hover:text-zinc-300"
              >
                Términos de Uso
              </button>
              <span aria-hidden="true">•</span>
              <button
                type="button"
                onClick={() => setActiveLegalDoc('fuentes')}
                className="transition-colors hover:text-zinc-300"
              >
                Fuentes (AniList)
              </button>
            </div>
          </nav>

          {/* Fila Inferior: Marca y Copyright */}
          <div className="flex flex-col items-center gap-2 border-t border-zinc-800/80 pt-6 text-center">
            <button
              type="button"
              onClick={() => navigateAndScroll('inicio')}
              className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]"
            >
              {CUSTOM_LOGO_URL.trim() !== '' && (
                <img
                  src={CUSTOM_LOGO_URL}
                  alt="Logo de Tenkai Radar"
                  className="h-7 w-auto shrink-0 object-contain"
                />
              )}
              <span className="font-display text-base sm:text-lg font-extrabold tracking-widest text-white uppercase">
                TENKAI <span className="text-[#9333EA]">RADAR</span>
              </span>
            </button>

            <p className="text-[11px] sm:text-xs text-zinc-400">
              Datos de emisión en tiempo real impulsados por AniList • Proyecto hermano de Tenkai Vault
            </p>

            <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-[#9333EA] shrink-0" />
              <span>© 2026 Tenkai Radar by Markmax</span>
            </p>
          </div>
        </div>
      </footer>

      {/* Modal limpio de Lectura Legal */}
      {currentDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          onClick={() => setActiveLegalDoc(null)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-white/10 bg-[#121216] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <Scale className="h-5 w-5 text-[#9333EA] shrink-0" />
                <h2
                  id="legal-modal-title"
                  className="font-display text-base sm:text-lg font-bold text-white"
                >
                  {currentDoc.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveLegalDoc(null)}
                aria-label="Cerrar aviso legal"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#08080A] text-zinc-400 transition-colors hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs sm:text-sm leading-relaxed text-zinc-300">
              {currentDoc.paragraphs.map((text, idx) => (
                <p key={idx}>{text}</p>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveLegalDoc(null)}
                className="min-h-[44px] rounded-lg bg-[#7C3AED] px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9333EA]"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
