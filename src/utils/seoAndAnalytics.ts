import { AnimeSeries } from '../types/series';

const BASE_TITLE = 'Tenkai Radar — Radar de Estrenos y Guías Manga';
const BASE_DESCRIPTION =
  'Radar de estrenos de anime en tiempo real, calendario semanal y guías de lectura manga sin spoilers ni relleno.';

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function upsertJsonLd(data: Record<string, unknown>) {
  if (typeof document === 'undefined') return;
  const scriptId = 'tenkai-dynamic-jsonld';
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function updatePageSeo(series: AnimeSeries | null) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const baseUrl = window.location.origin + window.location.pathname;

  if (!series) {
    document.title = BASE_TITLE;
    upsertMetaTag('name', 'description', BASE_DESCRIPTION);
    upsertMetaTag('property', 'og:type', 'website');
    upsertMetaTag('property', 'og:title', BASE_TITLE);
    upsertMetaTag('property', 'og:description', BASE_DESCRIPTION);
    upsertMetaTag('property', 'og:url', baseUrl);
    upsertMetaTag('name', 'twitter:title', BASE_TITLE);
    upsertMetaTag('name', 'twitter:description', BASE_DESCRIPTION);
    upsertCanonical(baseUrl);
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Tenkai Radar',
      applicationCategory: 'EntertainmentApplication',
      operatingSystem: 'All',
      inLanguage: 'es',
      description: BASE_DESCRIPTION,
      url: baseUrl,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    });
    return;
  }

  const routeId = series.aniListId || series.animeMalId;
  const pageUrl = `${baseUrl}#/anime/${routeId}`;
  const title = `${series.title} — Guía Manga y Estrenos | Tenkai Radar`;
  const bridgeNote = series.isCurated
    ? `Continúa en ${series.mangaBridge.volumeLabel} (${series.mangaBridge.chapterLabel}). ${series.fillerGuide.canonPercentage}% canon.`
    : `${series.fillerGuide.canonPercentage}% canon.`;
  const desc = `${bridgeNote} ${series.shortSynopsisSafe}`.slice(0, 158);

  document.title = title;
  upsertMetaTag('name', 'description', desc);
  upsertMetaTag('property', 'og:type', 'video.tv_show');
  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', desc);
  upsertMetaTag('property', 'og:url', pageUrl);
  if (series.coverUrl) {
    upsertMetaTag('property', 'og:image', series.coverUrl);
    upsertMetaTag('name', 'twitter:image', series.coverUrl);
  }
  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', desc);
  upsertCanonical(pageUrl);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@type': 'TVSeries',
    name: series.title,
    alternateName: series.altTitle || undefined,
    description: desc,
    image: series.coverUrl || undefined,
    genre: series.genres,
    url: pageUrl,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: series.malScore.toFixed(1),
      bestRating: '10',
      worstRating: '1',
      ratingCount: Math.max(10, Math.round((series.popularity || 1000) / 50)),
    },
  });
}

// Cookieless privacy-first analytics (supports GoatCounter or local cookie-free session counts)
const LOCAL_ANALYTICS_KEY = 'tenkai_cookieless_metrics_v1';

export function trackCookielessPageview(path: string, title?: string) {
  if (typeof window === 'undefined') return;

  try {
    const raw = sessionStorage.getItem(LOCAL_ANALYTICS_KEY);
    const data = raw
      ? (JSON.parse(raw) as { views: number; lastPath: string })
      : { views: 0, lastPath: '' };
    if (data.lastPath !== path) {
      sessionStorage.setItem(
        LOCAL_ANALYTICS_KEY,
        JSON.stringify({ views: data.views + 1, lastPath: path })
      );
    }
  } catch {
    // Ignore storage issues
  }

  // Optional GoatCounter cookieless endpoint if configured via meta/env
  const goatCounterSite = import.meta.env.VITE_GOATCOUNTER_CODE as string | undefined;
  if (goatCounterSite) {
    const url = `https://${goatCounterSite}.goatcounter.com/count?p=${encodeURIComponent(
      path
    )}&t=${encodeURIComponent(title || document.title)}`;
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url);
    }
  }
}
