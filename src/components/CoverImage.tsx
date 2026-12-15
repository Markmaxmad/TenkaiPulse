import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface CoverImageProps {
  src?: string;
  alt: string;
  title: string;
  formatLabel?: string;
  eager?: boolean;
  className?: string;
  imgClassName?: string;
}

export function CoverImage({
  src,
  alt,
  title,
  formatLabel = 'Manga',
  eager = false,
  className = '',
  imgClassName = '',
}: CoverImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [erroredSrc, setErroredSrc] = useState<string | null>(null);

  const isLoaded = Boolean(src) && loadedSrc === src;
  const hasError = Boolean(src) && erroredSrc === src;
  const showImage = Boolean(src) && !hasError;

  // Verificar sincronizadamente si el navegador ya tenía la imagen en caché al montar o cambiar src
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (!src || !img) return;
    if (img.complete) {
      if (img.naturalWidth > 0) {
        setLoadedSrc(src);
      } else {
        setErroredSrc(src);
      }
    }
  }, [src]);

  // Respaldo adicional tras montaje por si complete cambia entre frames
  useEffect(() => {
    const img = imgRef.current;
    if (!src || !img) return;
    if (img.complete) {
      if (img.naturalWidth > 0) {
        setLoadedSrc(src);
      } else {
        setErroredSrc(src);
      }
    }
  }, [src]);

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
          ref={imgRef}
          key={src}
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => {
            if (src) setLoadedSrc(src);
          }}
          onError={() => {
            if (src) setErroredSrc(src);
          }}
          className={`relative z-10 h-full w-full object-cover will-change-transform transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          } ${imgClassName}`}
        />
      )}
    </div>
  );
}
