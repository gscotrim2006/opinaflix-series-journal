/**
 * Serviço dedicado de comunicação com a API v3 do TMDB (somente servidor).
 * Autenticação exclusiva via Bearer Token (segredo TMDB_API_TOKEN).
 */
import {
  FALLBACK_LANGUAGE,
  PRIMARY_LANGUAGE,
  TMDB_BASE_URL,
  TMDB_ERROR_MESSAGES,
  assertTvEndpoint,
  hasEmptyOverview,
  mapDetails,
  mapSearchResponse,
  mapSeason,
  type RawSeasonResponse,
  type RawTvDetails,
  type RawTvSearchResponse,
  type SearchPage,
  type SeasonDetails,
  type SeriesDetails,
  type TmdbErrorCode,
  type TmdbResult,
} from "./tmdb.shared";

export class TmdbError extends Error {
  constructor(
    public code: TmdbErrorCode,
    message?: string,
  ) {
    super(message ?? TMDB_ERROR_MESSAGES[code]);
    this.name = "TmdbError";
  }
}

type Params = Record<string, string | number | boolean>;

function statusToCode(status: number): TmdbErrorCode {
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 404) return "not_found";
  if (status === 429) return "rate_limited";
  if (status === 400 || status === 422) return "invalid_request";
  return "server";
}

export async function tmdbFetch<T>(token: string, path: string, params: Params = {}): Promise<T> {
  assertTvEndpoint(path);
  if (!token) throw new TmdbError("config");

  const url = new URL(`${TMDB_BASE_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        accept: "application/json",
      },
    });
  } catch (error) {
    console.error(`[TMDB] Falha de rede em ${path}:`, error);
    throw new TmdbError("network");
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    console.error(`[TMDB] ${path} respondeu ${response.status}: ${body.slice(0, 300)}`);
    throw new TmdbError(statusToCode(response.status));
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new TmdbError("server");
  }
}

export function toFailure(error: unknown): { ok: false; error: { code: TmdbErrorCode; message: string } } {
  const code: TmdbErrorCode = error instanceof TmdbError ? error.code : "server";
  if (!(error instanceof TmdbError)) console.error("[TMDB] Erro inesperado:", error);
  return { ok: false, error: { code, message: TMDB_ERROR_MESSAGES[code] } };
}

/** GET /search/tv — pt-BR, com fallback en-US para sinopses vazias. */
export async function searchTv(token: string, query: string, page = 1): Promise<TmdbResult<SearchPage>> {
  try {
    const params = { query, page, include_adult: false };
    const primary = await tmdbFetch<RawTvSearchResponse>(token, "/search/tv", {
      ...params,
      language: PRIMARY_LANGUAGE,
    });
    let fallback: RawTvSearchResponse | null = null;
    if (hasEmptyOverview(primary.results)) {
      fallback = await tmdbFetch<RawTvSearchResponse>(token, "/search/tv", {
        ...params,
        language: FALLBACK_LANGUAGE,
      }).catch(() => null);
    }
    return { ok: true, data: mapSearchResponse(query, primary, fallback) };
  } catch (error) {
    return toFailure(error);
  }
}

/** GET /tv/{series_id} — detalhes completos da série. */
export async function getTvDetails(token: string, seriesId: number): Promise<TmdbResult<SeriesDetails>> {
  try {
    const path = `/tv/${seriesId}`;
    const primary = await tmdbFetch<RawTvDetails>(token, path, { language: PRIMARY_LANGUAGE });
    let fallback: RawTvDetails | null = null;
    if (!primary.overview?.trim()) {
      fallback = await tmdbFetch<RawTvDetails>(token, path, { language: FALLBACK_LANGUAGE }).catch(
        () => null,
      );
    }
    return { ok: true, data: mapDetails(primary, fallback) };
  } catch (error) {
    return toFailure(error);
  }
}

/** GET /tv/{series_id}/season/{season_number} — episódios da temporada. */
export async function getTvSeason(
  token: string,
  seriesId: number,
  seasonNumber: number,
): Promise<TmdbResult<SeasonDetails>> {
  try {
    const path = `/tv/${seriesId}/season/${seasonNumber}`;
    const primary = await tmdbFetch<RawSeasonResponse>(token, path, { language: PRIMARY_LANGUAGE });
    let fallback: RawSeasonResponse | null = null;
    if (hasEmptyOverview(primary.episodes ?? [])) {
      fallback = await tmdbFetch<RawSeasonResponse>(token, path, {
        language: FALLBACK_LANGUAGE,
      }).catch(() => null);
    }
    return { ok: true, data: mapSeason(seriesId, primary, fallback) };
  } catch (error) {
    return toFailure(error);
  }
}
