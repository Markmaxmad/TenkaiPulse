import { useEffect, useState } from 'react';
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
      'Tenkai Radar respeta tu privacidad: no solicitamos registro de cuentas, no recopilamos datos personales identificables y no utilizamos cookies de rastreo publicitario de terceros.',
      'La aplicación utiliza exclusivamente el almacenamiento local de tu navegador (localStorage) para recordar tu preferencia del modo "Sin Spoilers" y guardar una caché temporal de 15 minutos con el fin de acelerar la carga de horarios y portadas.',
      'Puedes borrar estos datos locales en cualquier momento desde la configuración de tu navegador.',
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
      'Tenkai Radar forma parte del ecosistema junto a su proyecto hermano Tenkai Vault, al que enlaza únicamente desde las guías de tomos para facilitar la búsqueda de ediciones físicas.',
    ],
  },
};

interface FooterProps {
  onSelectNavMode: (mode: NavFilterMode) => void;
}

export function Footer({ onSelectNavMode }: FooterProps) {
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

  return (
    <>
      <footer className="border-t border-white/[0.06] bg-[#08080A] pt-10 pb-8">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
            {/* Marca con Logo a la izquierda */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  onSelectNavMode('inicio');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[44px] items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]"
              >
                {CUSTOM_LOGO_URL.trim() !== '' && (
                  <img
                    src={CUSTOM_LOGO_URL}
                    alt="Logo de Tenkai Radar"
                    className="h-8 w-auto shrink-0 object-contain rounded-none"
                  />
                )}
                <span className="font-display text-lg font-extrabold tracking-tight text-white">
                  Tenkai <span className="text-[#9333EA]">Radar</span>
                </span>
              </button>

              <p className="max-w-sm text-xs sm:text-sm leading-relaxed text-zinc-400">
                Radar en tiempo real de estrenos de anime y guías editoriales Anime → Manga sin spoilers ni relleno.
              </p>

              <div className="pt-1">
                <a
                  href={TENKAI_VAULT_BASE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#C084FC] transition-colors hover:text-white"
                >
                  <span>Visitar Tenkai Vault (Tienda de Mangas)</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
            </div>

            {/* Navegación rápida */}
            <div>
              <h3 className="mb-3 font-display text-xs font-bold tracking-wider text-zinc-300 uppercase">
                Explorar
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectNavMode('en-emision')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Radar Semanal en Emisión
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectNavMode('calendario')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Calendario de Lanzamientos
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectNavMode('guias-manga')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Guías Anime → Manga
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectNavMode('directorio-az')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Directorio Completo (A-Z)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectNavMode('novedades')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Noticias y Novedades
                  </button>
                </li>
              </ul>
            </div>

            {/* Temas Legales y Transparencia */}
            <div>
              <h3 className="mb-3 font-display text-xs font-bold tracking-wider text-zinc-300 uppercase">
                Legal y Transparencia
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('aviso-legal')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Aviso Legal y Propiedad Intelectual
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('privacidad')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Política de Privacidad y Datos Locales
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('terminos')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Términos de Uso
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('fuentes')}
                    className="py-1 text-left transition-colors hover:text-white"
                  >
                    Fuentes de Datos (AniList) y Afiliados
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-white/[0.06] pt-6 text-[11px] sm:text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#9333EA] shrink-0" />
              <span>© {new Date().getFullYear()} Tenkai Radar. Guía informativa sin fines de alojamiento multimedia.</span>
            </p>
            <p className="text-zinc-500">
              Proyecto hermano de <span className="text-zinc-300 font-medium">Tenkai Vault</span> · Datos en vivo vía AniList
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
