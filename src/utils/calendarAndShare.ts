import { AiringScheduleEntry, AnimeSeries, PersonalTrackerItem } from '../types/series';

function formatIcsDateUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function downloadEpisodeIcs(params: {
  title: string;
  episode: number;
  airingAt: number;
  durationMinutes?: number;
  detailUrl?: string;
}) {
  const start = new Date(params.airingAt * 1000);
  const durationMs = (params.durationMinutes || 24) * 60 * 1000;
  const end = new Date(start.getTime() + durationMs);
  const now = new Date();
  const uid = `tenkai-${params.airingAt}-ep${params.episode}@tenkairadar.app`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tenkai Radar//Estrenos Anime//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDateUtc(now)}`,
    `DTSTART:${formatIcsDateUtc(start)}`,
    `DTEND:${formatIcsDateUtc(end)}`,
    `SUMMARY:${escapeIcsText(`${params.title} · Episodio ${params.episode}`)}`,
    `DESCRIPTION:${escapeIcsText(
      `Estreno del episodio ${params.episode} de ${params.title}. Seguimiento sin spoilers en Tenkai Radar.${
        params.detailUrl ? ` (${params.detailUrl})` : ''
      }`
    )}`,
    params.detailUrl ? `URL:${params.detailUrl}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`${params.title} Ep. ${params.episode} se estrena en 1 hora`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeSlug = params.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  a.href = url;
  a.download = `${safeSlug}-ep${params.episode}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  episode: number;
  airingAt: number;
  durationMinutes?: number;
}): string {
  const start = new Date(params.airingAt * 1000);
  const end = new Date(start.getTime() + (params.durationMinutes || 24) * 60 * 1000);
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${params.title} — Episodio ${params.episode}`,
    dates: `${formatIcsDateUtc(start)}/${formatIcsDateUtc(end)}`,
    details: `Estreno de ${params.title} (Ep. ${params.episode}). Consulta dónde continúa en el manga sin spoilers en Tenkai Radar.`,
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

async function tryLoadCorsImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

export async function generateWeeklyShareCardDataUrl(params: {
  items: Array<{
    series: AnimeSeries;
    tracker?: PersonalTrackerItem | null;
  }>;
  weekLabel?: string;
}): Promise<string> {
  const width = 1080;
  const visible = params.items.slice(0, 6);
  const height = Math.max(760, 290 + Math.ceil(Math.max(1, visible.length) / 2) * 230 + 90);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#08080A');
  bg.addColorStop(0.55, '#120F1D');
  bg.addColorStop(1, '#08080A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow
  const glow = ctx.createRadialGradient(920, 120, 20, 920, 120, 420);
  glow.addColorStop(0, 'rgba(147, 51, 234, 0.28)');
  glow.addColorStop(1, 'rgba(147, 51, 234, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Brand header
  ctx.fillStyle = '#C084FC';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('TENKAI RADAR · MI SEMANA DE ANIME', 56, 72);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px system-ui, -apple-system, sans-serif';
  ctx.fillText(params.weekLabel || 'Mi Radar Semanal', 56, 130);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${params.items.length} serie${params.items.length === 1 ? '' : 's'} en seguimiento · Sin spoilers ni relleno`,
    56,
    170
  );

  // Preload covers best-effort
  const images = await Promise.all(visible.map((v) => tryLoadCorsImage(v.series.coverUrl)));

  if (visible.length === 0) {
    ctx.fillStyle = '#141519';
    drawRoundedRect(ctx, 56, 230, width - 112, 240, 24);
    ctx.fill();
    ctx.fillStyle = '#E4E4E7';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('Agrega animes a Mi Lista para generar tu tarjeta semanal.', 96, 360);
  } else {
    visible.forEach((entry, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cardW = 468;
      const cardH = 200;
      const x = 56 + col * (cardW + 32);
      const y = 220 + row * (cardH + 26);

      ctx.fillStyle = '#141519';
      drawRoundedRect(ctx, x, y, cardW, cardH, 20);
      ctx.fill();
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cover box
      const coverX = x + 16;
      const coverY = y + 16;
      const coverW = 114;
      const coverH = 168;
      ctx.save();
      drawRoundedRect(ctx, coverX, coverY, coverW, coverH, 12);
      ctx.clip();
      const img = images[idx];
      if (img) {
        ctx.drawImage(img, coverX, coverY, coverW, coverH);
      } else {
        ctx.fillStyle = '#23252B';
        ctx.fillRect(coverX, coverY, coverW, coverH);
        ctx.fillStyle = '#C084FC';
        ctx.font = '800 32px system-ui, sans-serif';
        ctx.fillText(entry.series.title.slice(0, 2).toUpperCase(), coverX + 34, coverY + 96);
      }
      ctx.restore();

      // Card text
      const textX = coverX + coverW + 18;
      const textMaxW = cardW - coverW - 48;

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 23px system-ui, -apple-system, sans-serif';
      const titleLines = wrapCanvasText(ctx, entry.series.title, textMaxW, 2);
      titleLines.forEach((line, lineIdx) => {
        ctx.fillText(line, textX, y + 48 + lineIdx * 28);
      });

      const epWatched = entry.tracker?.episodesWatched ?? 0;
      const totalEp = entry.tracker?.totalEpisodes ?? entry.series.mangaBridge.totalEpisodes;
      const progressText = totalEp ? `Ep. ${epWatched}/${totalEp}` : `Ep. ${epWatched} vistos`;

      ctx.fillStyle = '#34D399';
      ctx.font = '700 18px monospace';
      ctx.fillText(
        entry.series.nextAiringEpisode
          ? `Próx. Ep.${entry.series.nextAiringEpisode.episode}`
          : entry.series.status === 'RELEASING'
          ? 'En emisión'
          : 'Catálogo',
        textX,
        y + 122
      );

      ctx.fillStyle = '#C084FC';
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.fillText(
        entry.series.isCurated
          ? `Manga: ${entry.series.mangaBridge.volumeLabel} · ${entry.series.mangaBridge.chapterLabel}`
          : progressText,
        textX,
        y + 154
      );

      ctx.fillStyle = '#FBBF24';
      ctx.font = '700 17px monospace';
      ctx.fillText(
        `★ ${entry.series.malScore.toFixed(1)}${entry.tracker?.rating ? ` · Tu nota: ${entry.tracker.rating}/10` : ''}`,
        textX,
        y + 180
      );
    });
  }

  // Footer strip
  ctx.fillStyle = '#71717A';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('tenkairadar · Calendario real + Puente al Manga sin relleno', 56, height - 38);

  return canvas.toDataURL('image/png');
}

export async function generateAnimeShareCardDataUrl(series: AnimeSeries): Promise<string> {
  const width = 1080;
  const height = 620;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#08080A');
  bg.addColorStop(1, '#161124');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const img = await tryLoadCorsImage(series.coverUrl);
  ctx.save();
  drawRoundedRect(ctx, 54, 54, 330, 500, 20);
  ctx.clip();
  if (img) {
    ctx.drawImage(img, 54, 54, 330, 500);
  } else {
    ctx.fillStyle = '#1E1B2E';
    ctx.fillRect(54, 54, 330, 500);
    ctx.fillStyle = '#C084FC';
    ctx.font = '800 72px system-ui, sans-serif';
    ctx.fillText(series.title.slice(0, 2).toUpperCase(), 155, 320);
  }
  ctx.restore();

  ctx.fillStyle = '#C084FC';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('TENKAI RADAR · FICHA SIN SPOILERS', 430, 88);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px system-ui, sans-serif';
  const titleLines = wrapCanvasText(ctx, series.title, 590, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, 430, 150 + idx * 52);
  });

  const baseY = 265;
  ctx.fillStyle = '#FBBF24';
  ctx.font = '700 28px monospace';
  ctx.fillText(`★ ${series.malScore.toFixed(1)} / 10`, 430, baseY);

  ctx.fillStyle = '#34D399';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(
    `${series.fillerGuide.canonPercentage}% Canon · ${series.fillerGuide.fillerPercentage}% Relleno`,
    640,
    baseY
  );

  // Manga Bridge Highlight
  ctx.fillStyle = '#191428';
  drawRoundedRect(ctx, 430, 305, 590, 128, 18);
  ctx.fill();
  ctx.strokeStyle = '#7C3AED';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#C084FC';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('PUENTE EXACTO AL MANGA', 456, 344);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText(
    series.isCurated
      ? `${series.mangaBridge.volumeLabel} · ${series.mangaBridge.chapterLabel}`
      : `${series.mangaBridge.format} · ${series.mangaBridge.chapterLabel}`,
    456,
    388
  );

  // Synopsis snippet
  ctx.fillStyle = '#D4D4D8';
  ctx.font = '400 20px system-ui, sans-serif';
  const synLines = wrapCanvasText(ctx, series.shortSynopsisSafe, 590, 3);
  synLines.forEach((line, idx) => {
    ctx.fillText(line, 430, 472 + idx * 28);
  });

  ctx.fillStyle = '#71717A';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('Tenkai Radar · Guía de estrenos, tomos y orden cronológico', 430, 578);

  return canvas.toDataURL('image/png');
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function buildWeeklyReleasesRssXml(
  entries: AiringScheduleEntry[],
  releasingFallback: AnimeSeries[] = []
): string {
  const origin =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://markmaxmad.github.io/TenkaiRadar/';
  const nowStr = new Date().toUTCString();

  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const itemsXml =
    entries.length > 0
      ? entries.slice(0, 40).map((entry) => {
          const pubDate = new Date(entry.airingAt * 1000).toUTCString();
          const link = `${origin}#/anime/${entry.series.aniListId || entry.series.animeMalId}`;
          return `    <item>
      <title>${escapeXml(`${entry.series.title} — Episodio ${entry.episode}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">tenkai-ep-${entry.id}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(
        `Estreno programado del episodio ${entry.episode}. Puntuación: ${entry.series.malScore.toFixed(1)}/10. ${entry.series.shortSynopsisSafe}`
      )}</description>
    </item>`;
        })
      : releasingFallback.slice(0, 25).map((series) => {
          const pubDate = series.nextAiringEpisode
            ? new Date(series.nextAiringEpisode.airingAt * 1000).toUTCString()
            : nowStr;
          const link = `${origin}#/anime/${series.aniListId || series.animeMalId}`;
          const epText = series.nextAiringEpisode ? `Episodio ${series.nextAiringEpisode.episode}` : 'En emisión';
          return `    <item>
      <title>${escapeXml(`${series.title} — ${epText}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">tenkai-series-${series.animeMalId}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(series.shortSynopsisSafe)}</description>
    </item>`;
        });

  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>Tenkai Radar — Estrenos Semanales de Anime</title>
    <link>${escapeXml(origin)}</link>
    <description>Feed semanal de estrenos de anime sincronizado con AniList, sin spoilers.</description>
    <language>es-es</language>
    <lastBuildDate>${nowStr}</lastBuildDate>
${itemsXml.join('\n')}
  </channel>
</rss>
`;
}

export function downloadWeeklyRssXml(
  entries: AiringScheduleEntry[],
  releasingFallback: AnimeSeries[] = []
) {
  const xml = buildWeeklyReleasesRssXml(entries, releasingFallback);
  const blob = new Blob([xml], { type: 'application/rss+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tenkai-radar-estrenos.xml';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
