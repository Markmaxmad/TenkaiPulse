import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface CoverImageProps {
  src?: string;
  alt: string;
  title: string;
  formatLabel?: string;
  className?: string;
}

export function CoverImage({ src, alt, title, formatLabel = 'Manga', className = '' }: CoverImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Reiniciar estado cuando cambia la URL (ej. al alternar Anime ↔ Manga)
  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [src]);

  const showImage = Boolean(src) && !hasError;

  return (
    <div className={`relative overflow-hidden bg-zinc-900 ${className}`}>
      {/* Esqueleto animado oscuro mientras llega la URL o se decodifica la portada */}
      {(!src || (showImage && !isLoaded)) && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-zinc-800"
        />
      )}

      {/* Respaldo visual editorial si falla la red */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-[#18181B] via-[#121216] to-[#08080A] p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-zinc-500">{formatLabel}</span>
            <BookOpen className="h-3.5 w-3.5 text-[#8B5CF6]/70" />
          </div>
          <p className="font-display text-xs sm:text-sm font-bold leading-snug text-zinc-200 line-clamp-3">
            {title}
          </p>
          <div className="h-0.5 w-8 bg-[#8B5CF6]/60" />
        </div>
      )}

      {showImage && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`relative z-10 h-full w-full object-cover transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
