import { AnimeSeries } from '../types/series';

/**
 * Normaliza texto eliminando tildes, diacríticos (ō -> o), signos y dobles espacios
 * para mejorar coincidencias de palabras clave en español, inglés y romaji.
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_:;,.!?/\\'"`()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SPANISH_SEARCH_ALIASES: Array<[string, string[]]> = [
  ['ataque a los titanes', ['shingeki no kyojin', 'attack on titan']],
  ['titanes', ['shingeki', 'attack on titan']],
  ['guardianes de la noche', ['kimetsu no yaiba', 'demon slayer']],
  ['cazador de demonios', ['kimetsu no yaiba', 'demon slayer']],
  ['bola de dragon', ['dragon ball']],
  ['caballeros del zodiaco', ['saint seiya']],
  ['supercampeones', ['captain tsubasa']],
  ['mi heroe academia', ['boku no hero academia', 'my hero academia']],
  ['el hombre motosierra', ['chainsaw man']],
  ['motosierra', ['chainsaw man']],
  ['espia familia', ['spy x family']],
  ['espias', ['spy x family']],
  ['piratas', ['one piece']],
  ['sombrero de paja', ['one piece']],
  ['un golpe', ['one punch man']],
  ['calvo con capa', ['one punch man']],
  ['hechiceria', ['jujutsu kaisen']],
  ['maldiciones', ['jujutsu kaisen']],
  ['cazadores', ['solo leveling', 'hunter x hunter']],
  ['futbol', ['blue lock', 'ao ashi', 'captain tsubasa']],
  ['voleibol', ['haikyu', 'haikyuu']],
  ['baloncesto', ['slam dunk', 'kuroko']],
  ['vikingos', ['vinland saga']],
  ['alquimista', ['fullmetal alchemist']],
  ['libreta de la muerte', ['death note']],
  ['cazador x', ['hunter x hunter']],
];

/**
 * Expande una consulta en español hacia términos equivalentes útiles para AniList.
 */
export function expandSearchTermsForApi(rawQuery: string): string[] {
  const normalized = normalizeSearchText(rawQuery);
  if (!normalized) return [];

  const extras: string[] = [];
  for (const [esKey, targets] of SPANISH_SEARCH_ALIASES) {
    if (normalized.includes(esKey) || esKey.includes(normalized)) {
      if (normalized.length >= 4) {
        extras.push(...targets);
      }
    }
  }
  return Array.from(new Set(extras)).slice(0, 2);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeWord(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  const re = new RegExp(`(?:^|\\s)${escapeRegExp(needle)}(?:$|\\s)`);
  return re.test(haystack);
}

export interface ScoredSearchResult {
  series: AnimeSeries;
  score: number;
  hasTitleOrKeywordMatch: boolean;
}

/**
 * Evalúa qué tan bien coincide una serie con la búsqueda del usuario.
 * Garantiza que palabras clave como "one" encuentren TODAS las obras con esa palabra
 * en su título, título alternativo, sinónimos o palabras clave antes que coincidencias débiles.
 */
export function scoreSearchMatch(series: AnimeSeries, rawQuery: string): ScoredSearchResult {
  const q = normalizeSearchText(rawQuery);
  if (!q) {
    return { series, score: 0, hasTitleOrKeywordMatch: false };
  }

  const tokens = q.split(' ').filter(Boolean);
  const titleNorm = normalizeSearchText(series.title);
  const altNorm = normalizeSearchText(series.altTitle || '');
  const keywordsNorm = (series.searchKeywords || []).map(normalizeSearchText).filter(Boolean);
  const genresNorm = series.genres.map(normalizeSearchText);
  const demoNorm = series.demographics.map(normalizeSearchText);
  const synopsisNorm = normalizeSearchText(series.shortSynopsisSafe || '');

  const primaryPool = [titleNorm, altNorm, ...keywordsNorm].filter(Boolean);
  const combinedPrimary = primaryPool.join(' ');

  let score = 0;
  let hasTitleOrKeywordMatch = false;

  // 1. Coincidencia exacta o de prefijo en título principal o alternativo
  if (titleNorm === q || altNorm === q) {
    score += 1200;
    hasTitleOrKeywordMatch = true;
  } else if (titleNorm.startsWith(q) || altNorm.startsWith(q)) {
    score += 850;
    hasTitleOrKeywordMatch = true;
  }

  // 2. Palabra completa dentro del título o título alternativo (ej: "one" en "One Piece", "The One Piece", "One-Punch Man")
  if (containsWholeWord(titleNorm, q) || containsWholeWord(altNorm, q)) {
    score += 620;
    hasTitleOrKeywordMatch = true;
  } else if (titleNorm.includes(q) || altNorm.includes(q)) {
    score += 420;
    hasTitleOrKeywordMatch = true;
  }

  // 3. Coincidencia en sinónimos / palabras clave oficiales
  for (const kw of keywordsNorm) {
    if (kw === q) {
      score += 520;
      hasTitleOrKeywordMatch = true;
      break;
    }
    if (containsWholeWord(kw, q)) {
      score += 360;
      hasTitleOrKeywordMatch = true;
      break;
    }
    if (kw.includes(q)) {
      score += 240;
      hasTitleOrKeywordMatch = true;
      break;
    }
  }

  // 4. Coincidencia multi-palabra (todos los tokens presentes en título/sinónimos)
  if (tokens.length > 1) {
    const matchedTokensInPrimary = tokens.filter(
      (t) => containsWholeWord(combinedPrimary, t) || combinedPrimary.includes(t)
    );
    if (matchedTokensInPrimary.length === tokens.length) {
      score += 320;
      hasTitleOrKeywordMatch = true;
    } else if (matchedTokensInPrimary.length > 0) {
      score += matchedTokensInPrimary.length * 70;
      hasTitleOrKeywordMatch = true;
    }
  } else if (!hasTitleOrKeywordMatch && tokens.length === 1) {
    // Alias en español -> título real
    for (const aliasTarget of expandSearchTermsForApi(q)) {
      const targetNorm = normalizeSearchText(aliasTarget);
      if (combinedPrimary.includes(targetNorm)) {
        score += 300;
        hasTitleOrKeywordMatch = true;
        break;
      }
    }
  }

  // 5. Coincidencia en géneros o demografía
  const matchedGenre = genresNorm.some((g) => g.includes(q)) || demoNorm.some((d) => d.includes(q));
  if (matchedGenre) {
    score += 180;
    hasTitleOrKeywordMatch = true;
  }

  // 6. Coincidencia en sinopsis (peso secundario)
  if (containsWholeWord(synopsisNorm, q)) {
    score += 45;
  } else if (synopsisNorm.includes(q)) {
    score += 20;
  }

  // Desempate por popularidad y nota
  if (score > 0) {
    score += Math.min(40, (series.malScore || 0) * 3) + (series.isCurated ? 18 : 0);
  }

  return { series, score, hasTitleOrKeywordMatch };
}

/**
 * Ordena y filtra resultados combinados para que todas las obras que contienen
 * la palabra clave aparezcan arriba y sin ruido irrelevante.
 */
export function rankAndFilterSearchResults(
  candidates: AnimeSeries[],
  rawQuery: string
): AnimeSeries[] {
  const q = normalizeSearchText(rawQuery);
  if (!q) return [];

  const scored = candidates.map((s) => scoreSearchMatch(s, q));
  const strongMatches = scored.filter((item) => item.hasTitleOrKeywordMatch);

  // Si hay coincidencias directas en título/sinónimos/género, priorizamos exclusivamente esas
  // (así al buscar "one" salen One Piece, One-Punch Man, One Week Friends, etc., sin ruido de sinopsis).
  const chosen =
    strongMatches.length >= 2
      ? strongMatches
      : scored.filter((item) => item.score > 0);

  return chosen
    .sort((a, b) => b.score - a.score)
    .map((item) => item.series);
}
