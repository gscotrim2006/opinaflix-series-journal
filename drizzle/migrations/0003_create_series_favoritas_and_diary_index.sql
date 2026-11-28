CREATE TABLE public.series_favoritas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  posicao integer NOT NULL CHECK (posicao BETWEEN 1 AND 4),
  tmdb_series_id integer NOT NULL CHECK (tmdb_series_id > 0),
  series_title text NOT NULL,
  series_poster text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT series_favoritas_user_posicao_key UNIQUE (user_id, posicao),
  CONSTRAINT series_favoritas_user_series_key UNIQUE (user_id, tmdb_series_id)
);

GRANT SELECT ON public.series_favoritas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.series_favoritas TO authenticated;
GRANT ALL ON public.series_favoritas TO service_role;

ALTER TABLE public.series_favoritas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view series_favoritas"
  ON public.series_favoritas
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Users can insert own series_favoritas"
  ON public.series_favoritas
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own series_favoritas"
  ON public.series_favoritas
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own series_favoritas"
  ON public.series_favoritas
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER series_favoritas_updated_at
  BEFORE UPDATE ON public.series_favoritas
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS catalogacoes_user_diary_idx
  ON public.catalogacoes (user_id, data_visualizacao DESC NULLS LAST, created_at DESC);