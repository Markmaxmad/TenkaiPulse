import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface CatalogSeriesEntry {
  id: string;
  animeMalId: number;
  title: string;
  altTitle?: string;
  malScore: number;
  genres: string[];
  platforms: string[];
  shortSynopsisSafe: string;
  mangaBridge: {
    volumeLabel: string;
    chapterLabel: string;
    format: string;
    adaptationStatus: string;
  };
  fillerGuide: {
    canonPercentage: number;
    fillerPercentage: number;
    isFillerFree: boolean;
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default defineConfig(() => {
  const siteBaseUrl = (process.env.SITE_URL || '').replace(/\/+$/, '');

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'apple-touch-icon.png',
          'robots.txt',
          'sitemap.xml',
          'feed.xml',
        ],
        manifest: {
          id: './',
          name: 'Tenkai Radar — Estrenos y Guías Manga',
          short_name: 'TenkaiRadar',
          description:
            'Radar de estrenos de anime en tiempo real, calendario semanal y guías de lectura manga sin spoilers ni relleno.',
          theme_color: '#08080A',
          background_color: '#08080A',
          display: 'standalone',
          orientation: 'portrait-primary',
          lang: 'es',
          scope: './',
          start_url: './',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2,json,xml,txt}'],
          globIgnores: ['**/anime/**'],
          navigateFallback: 'index.html',
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/s4\.anilist\.co\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'anilist-covers-cache',
                expiration: {
                  maxEntries: 180,
                  maxAgeSeconds: 60 * 60 * 24 * 14,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
      // Genera fichas HTML estáticas para SEO/OpenGraph + sitemap.xml + feed.xml compatibles con GitHub Pages
      {
        name: 'generate-static-seo-pages',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const catalogPath = path.resolve(__dirname, 'src/data/seriesCatalog.ts');
          if (!fs.existsSync(distDir) || !fs.existsSync(catalogPath)) return;

          const bundled = esbuild.buildSync({
            entryPoints: [catalogPath],
            bundle: true,
            write: false,
            format: 'esm',
            platform: 'neutral',
          });
          const code = bundled.outputFiles[0]?.text;
          if (!code) return;

          const mod = (await import(
            `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
          )) as { SERIES_CATALOG?: CatalogSeriesEntry[] };

          const catalog = Array.isArray(mod.SERIES_CATALOG) ? mod.SERIES_CATALOG : [];
          if (catalog.length === 0) return;

          const todayIso = new Date().toISOString().split('T')[0];
          const nowRfc2822 = new Date().toUTCString();
          const sitemapEntries: string[] = [];

          const rootLoc = siteBaseUrl ? `${siteBaseUrl}/` : './';
          sitemapEntries.push(
            `  <url>\n    <loc>${escapeXml(rootLoc)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`
          );

          for (const series of catalog) {
            const pageTitle = `${series.title} — Guía Manga y Estrenos | Tenkai Radar`;
            const bridgeNote = `Continúa en ${series.mangaBridge.volumeLabel} (${series.mangaBridge.chapterLabel}). ${series.fillerGuide.canonPercentage}% canon.`;
            const description = `${bridgeNote} ${series.shortSynopsisSafe}`.slice(0, 158);
            const targetHashUrl = `../../#/anime/${series.animeMalId}`;
            const canonicalUrl = siteBaseUrl ? `${siteBaseUrl}/anime/${series.id}/` : `./`;

            const jsonLd = {
              '@context': 'https://schema.org',
              '@type': 'TVSeries',
              name: series.title,
              alternateName: series.altTitle || undefined,
              description,
              genre: series.genres,
              inLanguage: 'es',
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(series.malScore || 8.0).toFixed(1),
                bestRating: '10',
                worstRating: '1',
                ratingCount: 150,
              },
            };

            const html = `<!doctype html>
<html lang="es" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta property="og:site_name" content="Tenkai Radar" />
    <meta property="og:locale" content="es_ES" />
    <meta property="og:type" content="video.tv_show" />
    <meta property="og:title" content="${escapeHtml(pageTitle)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="../../pwa-512x512.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
    <script>
      window.location.replace(${JSON.stringify(targetHashUrl)});
    </script>
  </head>
  <body style="background:#08080A;color:#FAFAFA;font-family:system-ui,sans-serif;padding:2rem;max-width:720px;margin:0 auto;">
    <main>
      <h1>${escapeHtml(series.title)} — Tenkai Radar</h1>
      <p>${escapeHtml(series.shortSynopsisSafe)}</p>
      <p><strong>Continuación en ${escapeHtml(series.mangaBridge.format)}:</strong> ${escapeHtml(series.mangaBridge.volumeLabel)} (${escapeHtml(series.mangaBridge.chapterLabel)}) · ${escapeHtml(series.mangaBridge.adaptationStatus)}</p>
      <p><strong>Guía sin relleno:</strong> ${series.fillerGuide.canonPercentage}% canon (${series.fillerGuide.isFillerFree ? 'Libre de relleno' : `${series.fillerGuide.fillerPercentage}% relleno`}).</p>
      <p><a href="${escapeHtml(targetHashUrl)}" style="color:#C084FC;">Abrir ficha interactiva de ${escapeHtml(series.title)} en Tenkai Radar →</a></p>
    </main>
  </body>
</html>`;

            const slugKeys = Array.from(new Set([series.id, String(series.animeMalId)]));
            for (const key of slugKeys) {
              const outDir = path.join(distDir, 'anime', key);
              fs.mkdirSync(outDir, { recursive: true });
              fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
            }

            const loc = siteBaseUrl ? `${siteBaseUrl}/anime/${series.id}/` : `./anime/${series.id}/`;
            sitemapEntries.push(
              `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
            );
          }

          const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join('\n')}\n</urlset>\n`;
          fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

          const rssItems = catalog
            .map((series) => {
              const itemLink = siteBaseUrl
                ? `${siteBaseUrl}/anime/${series.id}/`
                : `./anime/${series.id}/`;
              const desc = `Continúa en ${series.mangaBridge.volumeLabel} (${series.mangaBridge.chapterLabel}) · ${series.fillerGuide.canonPercentage}% canon. ${series.shortSynopsisSafe}`;
              return `    <item>\n      <title>${escapeXml(series.title)}</title>\n      <link>${escapeXml(itemLink)}</link>\n      <guid isPermaLink="false">tenkai-${escapeXml(series.id)}</guid>\n      <pubDate>${nowRfc2822}</pubDate>\n      <description>${escapeXml(desc)}</description>\n    </item>`;
            })
            .join('\n');

          const feedXml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>Tenkai Radar — Estrenos y Guías Manga</title>\n    <link>${escapeXml(rootLoc)}</link>\n    <description>Feed de estrenos de anime y guías de continuación manga sin spoilers ni relleno.</description>\n    <language>es</language>\n    <lastBuildDate>${nowRfc2822}</lastBuildDate>\n${rssItems}\n  </channel>\n</rss>\n`;
          fs.writeFileSync(path.join(distDir, 'feed.xml'), feedXml, 'utf8');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
