/**
 * Regras e consultas das 4 séries favoritas do perfil (US012).
 */
import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import type { CatalogacaoRow } from "./catalogacao";

export const FAVORITE_SLOTS = [1, 2, 3, 4] as const;
export type FavoritePosition = (typeof FAVORITE_SLOTS)[number];
export type FavoriteRow = Tables<"series_favoritas">;

export type FavoriteSlot = {
  posicao: FavoritePosition;
  item: FavoriteRow | null;
};

export type CatalogedSeriesOption = {
  tmdbSeriesId: number;
  seriesTitle: string;
  seriesPoster: string | null;
  latestNota: number | null;
};

export type FavoritesResult = { ok: true; data: FavoriteRow[] } | { ok: false; message: string };

/** Distribui os registros salvos nos 4 slots fixos (posições 1 a 4). */
export function mapFavoritesToSlots(rows: readonly FavoriteRow[]): FavoriteSlot[] {
  const byPos = new Map<number, FavoriteRow>();
  for (const row of rows) {
    if (row.posicao >= 1 && row.posicao <= 4 && !byPos.has(row.posicao)) {
      byPos.set(row.posicao, row);
    }
  }
  return FAVORITE_SLOTS.map((posicao) => ({ posicao, item: byPos.get(posicao) ?? null }));
}

/** Monta e valida o registro para salvar uma série em uma das 4 posições favoritas. */
export function buildFavoriteUpsert(
  userId: string,
  posicao: number,
  series: { tmdbSeriesId: number; seriesTitle: string; seriesPoster: string | null },
): TablesInsert<"series_favoritas"> {
  if (!Number.isInteger(posicao) || posicao < 1 || posicao > 4) {
    throw new Error("A posição da série favorita precisa estar entre 1 e 4.");
  }
  if (!Number.isInteger(series.tmdbSeriesId) || series.tmdbSeriesId <= 0) {
    throw new Error("Série inválida.");
  }
  const title = series.seriesTitle.trim();
  if (!title) {
    throw new Error("Informe o título da série.");
  }
  return {
    user_id: userId,
    posicao,
    tmdb_series_id: series.tmdbSeriesId,
    series_title: title,
    series_poster: series.seriesPoster,
  };
}

type CatalogedSeriesSlice = Pick<
  CatalogacaoRow,
  "tmdb_series_id" | "series_title" | "series_poster" | "tipo" | "nota"
>;

/** Agrupa catalogações por série (preservando ordem de chegada) e extrai a última nota de série completa. */
export function dedupeCatalogedSeries(rows: readonly CatalogedSeriesSlice[]): CatalogedSeriesOption[] {
  const byId = new Map<number, CatalogedSeriesOption>();
  for (const row of rows) {
    const existing = byId.get(row.tmdb_series_id);
    const seriesNota = row.tipo === "serie" && row.nota !== null ? row.nota : null;
    if (!existing) {
      byId.set(row.tmdb_series_id, {
        tmdbSeriesId: row.tmdb_series_id,
        seriesTitle: row.series_title?.trim() || `Série #${row.tmdb_series_id}`,
        seriesPoster: row.series_poster,
        latestNota: seriesNota,
      });
    } else {
      if (!existing.seriesPoster && row.series_poster) existing.seriesPoster = row.series_poster;
      if (existing.latestNota === null && seriesNota !== null) existing.latestNota = seriesNota;
    }
  }
  return Array.from(byId.values());
}

export const userFavoritesQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["series_favoritas", userId] as const,
    queryFn: async (): Promise<FavoritesResult> => {
      const { data, error } = await supabase
        .from("series_favoritas")
        .select("*")
        .eq("user_id", userId)
        .order("posicao", { ascending: true });
      if (error) {
        console.error("[OpinaFlix] Falha ao buscar séries favoritas:", error);
        return { ok: false, message: "Não foi possível carregar suas séries favoritas agora." };
      }
      return { ok: true, data: data ?? [] };
    },
  });

export const userCatalogedSeriesQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["catalogacoes", "series-unicas", userId] as const,
    queryFn: async (): Promise<CatalogedSeriesOption[]> => {
      const { data, error } = await supabase
        .from("catalogacoes")
        .select("tmdb_series_id, series_title, series_poster, tipo, nota")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) {
        console.error("[OpinaFlix] Falha ao listar séries catalogadas:", error);
        return [];
      }
      return dedupeCatalogedSeries(data ?? []);
    },
  });