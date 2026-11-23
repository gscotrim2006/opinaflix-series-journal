CREATE TABLE public.catalogacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  tipo text NOT NULL CHECK (tipo IN ('serie', 'episodio')),
  tmdb_series_id integer NOT NULL CHECK (tmdb_series_id > 0),
  series_title text,
  series_poster text,
  season_number integer CHECK (season_number IS NULL OR season_number >= 0),
  episode_number integer CHECK (episode_number IS NULL OR episode_number >= 0),
  episode_title text,
  nota integer CHECK (nota IS NULL OR nota BETWEEN 1 AND 10),
  data_visualizacao date,
  review text CHECK (review IS NULL OR char_length(review) <= 2000),
  CONSTRAINT catalogacoes_tipo_campos CHECK (
    (tipo = 'serie' AND season_number IS NULL AND episode_number IS NULL)
    OR (tipo = 'episodio' AND season_number IS NOT NULL AND episode_number IS NOT NULL)
  )
);

CREATE INDEX catalogacoes_user_created_idx ON public.catalogacoes (user_id, created_at DESC);
CREATE INDEX catalogacoes_user_series_idx ON public.catalogacoes (user_id, tmdb_series_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.catalogacoes TO authenticated;
GRANT ALL ON public.catalogacoes TO service_role;

ALTER TABLE public.catalogacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own catalogacoes" ON public.catalogacoes
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own catalogacoes" ON public.catalogacoes
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own catalogacoes" ON public.catalogacoes
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own catalogacoes" ON public.catalogacoes
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.validate_catalogacao()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.data_visualizacao IS NOT NULL AND NEW.data_visualizacao > (now() AT TIME ZONE 'America/Sao_Paulo')::date + 1 THEN
    RAISE EXCEPTION 'A data de visualização não pode ser no futuro.' USING ERRCODE = '22007';
  END IF;
  IF NEW.review IS NOT NULL AND btrim(NEW.review) = '' THEN
    NEW.review = NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER catalogacoes_validate
  BEFORE INSERT OR UPDATE ON public.catalogacoes
  FOR EACH ROW EXECUTE FUNCTION public.validate_catalogacao();

CREATE TRIGGER catalogacoes_updated_at
  BEFORE UPDATE ON public.catalogacoes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();