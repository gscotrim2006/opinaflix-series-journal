/**
 * Código compartilhado (cliente + servidor) da integração com o TMDB.
 * Só contém tipos, constantes e funções puras — nada de credenciais aqui.
 */

export const TMDB_BASE_URL = "https://api.themoviedb.org/3";
export const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";
export const PRIMARY_LANGUAGE = "pt-BR";
export const FALLBACK_LANGUAGE = "en-US";

/**
 * Escopo estrito de séries: somente estes endpoints de TV podem ser chamados.
 * Qualquer outro caminho (ex.: /movie, /search/multi, /search/movie) é recusado.
 */
const ALLOWED_TV_ENDPOINTS: readonly RegExp[] = [
  /^\/search\/tv$/,
  /^\/tv\/\d+$/,
  /^\/tv\/\d+\/season\/\d+$/,
];

export function isAllowedTvEndpoint(path: string): boolean {
  return ALLOWED_TV_ENDPOINTS.some((pattern) => pattern.test(path));
}

export function assertTvEndpoint(path: string): void {
  if (!isAllowedTvEndpoint(path)) {
    throw new Error(`Endpoint do TMDB fora do escopo de séries: ${path}`);
  }
}

// ---------- Tipos crus (resposta do TMDB) ----------

export interface RawTvSearchItem {
  id: number;
  name: string;
  original_name?: string;
  overview?: string | null;
  first_air_date?: string | null;
  poster_path?: string | null;
  vote_average?: number;
  vote_count?: number;
}

export interface RawTvSearchResponse {
  page: number;
  results: RawTvSearchItem[];
  total_pages: number;
  total_results: number;
}

export interface RawTvDetails {
  id: number;
  name: string;
  original_name?: string;
  overview?: string | null;
  tagline?: string | null;
  first_air_date?: string | null;
  last_air_date?: string | null;
  genres?: { id: number; name: string }[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  poster_path?: string | null;
  backdrop_path?: string | null;
  status?: string;
  in_production?: boolean;
  vote_average?: number;
  vote_count?: number;
  seasons?: {
    id: number;
    season_number: number;
    name: string;
    episode_count?: number;
    air_date?: string | null;
    poster_path?: string | null;
  }[];
}

export interface RawSeasonResponse {
  id: number;
  name: string;
  season_number: number;
  overview?: string | null;
  air_date?: string | null;
  poster_path?: string | null;
  episodes?: {
    id: number;
    episode_number: number;
    name: string;
    overview?: string | null;
    air_date?: string | null;
    runtime?: number | null;
    still_path?: string | null;
    vote_average?: number;
  }[];
}

// ---------- Tipos da aplicação ----------

export interface SeriesSummary {
  id: number;
  name: string;
  originalName: string;
  overview: string;
  year: number | null;
  posterUrl: string | null;
  rating: number | null;
}

export interface SearchPage {
  query: string;
  page: number;
  totalPages: number;
  totalResults: number;
  results: SeriesSummary[];
}

export interface SeasonSummary {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  year: number | null;
  posterUrl: string | null;
}

export interface SeriesDetails {
  id: number;
  name: string;
  originalName: string;
  overview: string;
  tagline: string;
  genres: string[];
  year: number | null;
  lastYear: number | null;
  numberOfSeasons: number;
  numberOfEpisodes: number;
  posterUrl: string | null;
  backdropUrl: string | null;
  status: string;
  inProduction: boolean;
  rating: number | null;
  seasons: SeasonSummary[];
}

export interface Episode {
  id: number;
  episodeNumber: number;
  name: string;
  overview: string;
  airDate: string | null;
  runtime: number | null;
  stillUrl: string | null;
  rating: number | null;
}

export interface SeasonDetails {
  seriesId: number;
  seasonNumber: number;
  name: string;
  overview: string;
  episodes: Episode[];
}

export type TmdbErrorCode =
  | "config"
  | "network"
  | "unauthorized"
  | "not_found"
  | "rate_limited"
  | "server"
  | "invalid_request";

export type TmdbResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: TmdbErrorCode; message: string } };

export const TMDB_ERROR_MESSAGES: Record<TmdbErrorCode, string> = {
  config: "O serviço de séries ainda não está configurado. Tente novamente mais tarde.",
  network: "Não foi possível conectar ao serviço de séries. Verifique sua internet e tente de novo.",
  unauthorized: "O acesso ao catálogo de séries foi recusado. Avise a equipe do OpinaFlix.",
  not_found: "Não encontramos essa série.",
  rate_limited: "Muitas buscas em pouco tempo. Aguarde alguns segundos e tente de novo.",
  server: "O catálogo de séries está instável no momento. Tente novamente em instantes.",
  invalid_request: "Não foi possível entender essa busca. Revise o texto e tente de novo.",
};

// ---------- Funções puras de mapeamento ----------

export function imageUrl(path: string | null | undefined): string | null {
  return path ? `${TMDB_IMAGE_BASE_URL}${path}` : null;
}

export function yearFrom(date: string | null | undefined): number | null {
  if (!date) return null;
  const year = Number.parseInt(date.slice(0, 4), 10);
  return Number.isFinite(year) ? year : null;
}

/** Usa o texto em pt-BR; se vier vazio, usa o fallback em en-US. */
export function pickOverview(
  primary: string | null | undefined,
  fallback: string | null | undefined,
): string {
  const main = primary?.trim() ?? "";
  if (main) return main;
  return fallback?.trim() ?? "";
}

export function hasEmptyOverview(items: { overview?: string | null }[]): boolean {
  return items.some((item) => !item.overview?.trim());
}

function ratingFrom(vote: number | undefined, count?: number): number | null {
  if (vote === undefined || vote <= 0) return null;
  if (count !== undefined && count === 0) return null;
  return Math.round(vote * 10) / 10;
}

export function mapSearchResponse(
  query: string,
  primary: RawTvSearchResponse,
  fallback: RawTvSearchResponse | null,
): SearchPage {
  const fallbackById = new Map((fallback?.results ?? []).map((item) => [item.id, item]));
  return {
    query,
    page: primary.page,
    totalPages: primary.total_pages,
    totalResults: primary.total_results,
    results: primary.results.map((item) => ({
      id: item.id,
      name: item.name,
      originalName: item.original_name ?? item.name,
      overview: pickOverview(item.overview, fallbackById.get(item.id)?.overview),
      year: yearFrom(item.first_air_date),
      posterUrl: imageUrl(item.poster_path),
      rating: ratingFrom(item.vote_average, item.vote_count),
    })),
  };
}

export function mapDetails(primary: RawTvDetails, fallback: RawTvDetails | null): SeriesDetails {
  return {
    id: primary.id,
    name: primary.name,
    originalName: primary.original_name ?? primary.name,
    overview: pickOverview(primary.overview, fallback?.overview),
    tagline: pickOverview(primary.tagline, fallback?.tagline),
    genres: (primary.genres ?? []).map((genre) => genre.name),
    year: yearFrom(primary.first_air_date),
    lastYear: yearFrom(primary.last_air_date),
    numberOfSeasons: primary.number_of_seasons ?? 0,
    numberOfEpisodes: primary.number_of_episodes ?? 0,
    posterUrl: imageUrl(primary.poster_path),
    backdropUrl: imageUrl(primary.backdrop_path),
    status: primary.status ?? "",
    inProduction: primary.in_production ?? false,
    rating: ratingFrom(primary.vote_average, primary.vote_count),
    seasons: (primary.seasons ?? []).map((season) => ({
      seasonNumber: season.season_number,
      name: season.name,
      episodeCount: season.episode_count ?? 0,
      year: yearFrom(season.air_date),
      posterUrl: imageUrl(season.poster_path),
    })),
  };
}

export function mapSeason(
  seriesId: number,
  primary: RawSeasonResponse,
  fallback: RawSeasonResponse | null,
): SeasonDetails {
  const fallbackById = new Map((fallback?.episodes ?? []).map((ep) => [ep.id, ep]));
  return {
    seriesId,
    seasonNumber: primary.season_number,
    name: primary.name,
    overview: pickOverview(primary.overview, fallback?.overview),
    episodes: (primary.episodes ?? []).map((ep) => ({
      id: ep.id,
      episodeNumber: ep.episode_number,
      name: ep.name,
      overview: pickOverview(ep.overview, fallbackById.get(ep.id)?.overview),
      airDate: ep.air_date ?? null,
      runtime: ep.runtime ?? null,
      stillUrl: imageUrl(ep.still_path),
      rating: ratingFrom(ep.vote_average),
    })),
  };
}

const STATUS_LABELS: Record<string, string> = {
  "Returning Series": "Em exibição",
  Ended: "Finalizada",
  Canceled: "Cancelada",
  "In Production": "Em produção",
  Planned: "Planejada",
  Pilot: "Piloto",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
