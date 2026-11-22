import { queryOptions } from "@tanstack/react-query";

import { getSeasonEpisodes, getSeriesDetails, searchSeries } from "./tmdb.functions";
import { TMDB_ERROR_MESSAGES, type TmdbResult } from "./tmdb.shared";

const FIVE_MINUTES = 5 * 60 * 1000;

/** Falhas de transporte (sem internet, sessão expirada) viram um resultado de erro amigável. */
async function safely<T>(call: () => Promise<TmdbResult<T>>): Promise<TmdbResult<T>> {
  try {
    return await call();
  } catch (error) {
    console.error("[OpinaFlix] Falha ao consultar séries:", error);
    return { ok: false, error: { code: "network", message: TMDB_ERROR_MESSAGES.network } };
  }
}

export const searchQueryOptions = (query: string, page = 1) =>
  queryOptions({
    queryKey: ["tmdb", "search", query, page],
    staleTime: FIVE_MINUTES,
    queryFn: () => safely(() => searchSeries({ data: { query, page } })),
  });

export const seriesDetailsQueryOptions = (seriesId: number) =>
  queryOptions({
    queryKey: ["tmdb", "series", seriesId],
    staleTime: FIVE_MINUTES,
    queryFn: () => safely(() => getSeriesDetails({ data: { seriesId } })),
  });

export const seasonQueryOptions = (seriesId: number, seasonNumber: number) =>
  queryOptions({
    queryKey: ["tmdb", "series", seriesId, "season", seasonNumber],
    staleTime: FIVE_MINUTES,
    queryFn: () => safely(() => getSeasonEpisodes({ data: { seriesId, seasonNumber } })),
  });
