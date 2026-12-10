-- =====================================================================
-- Tenkai Radar · Esquema SQL y Seguridad RLS para Supabase
-- Ejecuta este script en el SQL Editor de tu proyecto en Supabase
-- =====================================================================

-- 1. Lista de Seguimiento (Watchlist)
CREATE TABLE IF NOT EXISTS public.radar_watchlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  anime_id integer NOT NULL,
  anime_title text NOT NULL,
  cover_url text,
  genres text[] NOT NULL DEFAULT '{}',
  added_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, anime_id)
);

ALTER TABLE public.radar_watchlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuarios ven su propia watchlist" ON public.radar_watchlist;
CREATE POLICY "Usuarios ven su propia watchlist"
  ON public.radar_watchlist
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios insertan en su propia watchlist" ON public.radar_watchlist;
CREATE POLICY "Usuarios insertan en su propia watchlist"
  ON public.radar_watchlist
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios actualizan su propia watchlist" ON public.radar_watchlist;
CREATE POLICY "Usuarios actualizan su propia watchlist"
  ON public.radar_watchlist
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios eliminan de su propia watchlist" ON public.radar_watchlist;
CREATE POLICY "Usuarios eliminan de su propia watchlist"
  ON public.radar_watchlist
  FOR DELETE
  USING (auth.uid() = user_id);

-- 2. Valoraciones estilo IMDb (1 a 10 estrellas)
CREATE TABLE IF NOT EXISTS public.radar_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  anime_id integer NOT NULL,
  anime_title text NOT NULL,
  cover_url text,
  genres text[] NOT NULL DEFAULT '{}',
  score integer NOT NULL CHECK (score >= 1 AND score <= 10),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, anime_id)
);

ALTER TABLE public.radar_ratings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuarios ven sus propias valoraciones" ON public.radar_ratings;
CREATE POLICY "Usuarios ven sus propias valoraciones"
  ON public.radar_ratings
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios guardan sus propias valoraciones" ON public.radar_ratings;
CREATE POLICY "Usuarios guardan sus propias valoraciones"
  ON public.radar_ratings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios actualizan sus propias valoraciones" ON public.radar_ratings;
CREATE POLICY "Usuarios actualizan sus propias valoraciones"
  ON public.radar_ratings
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios borran sus propias valoraciones" ON public.radar_ratings;
CREATE POLICY "Usuarios borran sus propias valoraciones"
  ON public.radar_ratings
  FOR DELETE
  USING (auth.uid() = user_id);

-- 3. Aportes de la comunidad (puente manga / episodios de relleno)
CREATE TABLE IF NOT EXISTS public.radar_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  anime_id integer NOT NULL,
  anime_title text NOT NULL,
  contribution_type text NOT NULL CHECK (contribution_type IN ('manga_bridge', 'filler_guide', 'other')),
  suggested_volume text,
  suggested_chapter text,
  notes text NOT NULL CHECK (char_length(notes) BETWEEN 5 AND 1000),
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.radar_contributions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuarios ven sus propios aportes" ON public.radar_contributions;
CREATE POLICY "Usuarios ven sus propios aportes"
  ON public.radar_contributions
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios envían sus propios aportes" ON public.radar_contributions;
CREATE POLICY "Usuarios envían sus propios aportes"
  ON public.radar_contributions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 4. Reseñas cortas de la comunidad estilo IMDb (con etiqueta opcional de spoiler)
CREATE TABLE IF NOT EXISTS public.radar_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  anime_id integer NOT NULL,
  anime_title text NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 10),
  headline text NOT NULL CHECK (char_length(headline) BETWEEN 3 AND 120),
  body text NOT NULL CHECK (char_length(body) BETWEEN 10 AND 1200),
  contains_spoilers boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_radar_reviews_anime_id
  ON public.radar_reviews (anime_id, created_at DESC);

ALTER TABLE public.radar_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Cualquiera puede leer reseñas" ON public.radar_reviews;
CREATE POLICY "Cualquiera puede leer reseñas"
  ON public.radar_reviews
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Usuarios publican sus propias reseñas" ON public.radar_reviews;
CREATE POLICY "Usuarios publican sus propias reseñas"
  ON public.radar_reviews
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios eliminan sus propias reseñas" ON public.radar_reviews;
CREATE POLICY "Usuarios eliminan sus propias reseñas"
  ON public.radar_reviews
  FOR DELETE
  USING (auth.uid() = user_id);

-- 5. Votaciones y Encuestas de la Comunidad (1 voto por usuario y encuesta)
CREATE TABLE IF NOT EXISTS public.radar_poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  poll_id text NOT NULL,
  option_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, poll_id)
);

CREATE INDEX IF NOT EXISTS idx_radar_poll_votes_poll_id
  ON public.radar_poll_votes (poll_id);

ALTER TABLE public.radar_poll_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Cualquiera puede ver resultados de encuestas" ON public.radar_poll_votes;
CREATE POLICY "Cualquiera puede ver resultados de encuestas"
  ON public.radar_poll_votes
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Usuarios emiten su voto" ON public.radar_poll_votes;
CREATE POLICY "Usuarios emiten su voto"
  ON public.radar_poll_votes
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios cambian su voto" ON public.radar_poll_votes;
CREATE POLICY "Usuarios cambian su voto"
  ON public.radar_poll_votes
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios retiran su voto" ON public.radar_poll_votes;
CREATE POLICY "Usuarios retiran su voto"
  ON public.radar_poll_votes
  FOR DELETE
  USING (auth.uid() = user_id);

