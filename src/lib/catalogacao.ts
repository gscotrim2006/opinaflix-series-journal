/**
 * Regras da catalogação (Catalogacao / CatalogaSerie / CatalogaEpisodio).
 * Funções puras, usadas pelo modal e pelos testes.
 */
import { format, isValid, parseISO } from "date-fns";
import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type CatalogacaoTipo = "serie" | "episodio";
export type CatalogacaoRow = Tables<"catalogacoes">;

export const REVIEW_MAX_LENGTH = 2000;
export const STAR_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;

/** Estrelas na tela (0,5 a 5) → nota no banco (1 a 10). Sem nota → null. */
export function starsToNota(stars: number | null): number | null {
  if (stars === null) return null;
  const nota = Math.round(stars * 2);
  if (nota < 1 || nota > 10 || nota !== stars * 2) {
    throw new Error("A nota precisa ser de 0,5 a 5 estrelas, em passos de 0,5.");
  }
  return nota;
}

/** Nota no banco (1 a 10) → estrelas na tela (0,5 a 5). */
export function notaToStars(nota: number | null): number | null {
  if (nota === null || nota < 1 || nota > 10) return null;
  return nota / 2;
}

/** "3,5 estrelas", "1 estrela", "Sem nota". */
export function formatStars(stars: number | null): string {
  if (stars === null) return "Sem nota";
  const n = stars.toLocaleString("pt-BR", { minimumFractionDigits: stars % 1 ? 1 : 0 });
  return `${n} ${stars <= 1 ? "estrela" : "estrelas"}`;
}

/** Código curto do episódio: "T1 E03" ou "Especial E01". */
export function formatEpisodeCode(seasonNumber: number, episodeNumber: number): string {
  const ep = `E${String(episodeNumber).padStart(2, "0")}`;
  return seasonNumber === 0 ? `Especial ${ep}` : `T${seasonNumber} ${ep}`;
}

/** Converte "aaaa-mm-dd" do banco em Date local sem deslocamento de fuso. */
export function parseIsoDateLocal(value: string | null): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  return date;
}

/** Formata "aaaa-mm-dd" para exibição em português ("20 de nov. de 2026"). */
export function formatCatalogacaoDate(value: string | null): string | null {
  const date = parseIsoDateLocal(value);
  if (!date) return null;
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

/**
 * Valida a data de visualização (opcional). Retorna a data no formato do banco
 * (aaaa-mm-dd), null quando vazia, ou um erro quando inválida/no futuro.
 */
export function validateDataVisualizacao(
  value: Date | string | null | undefined,
  today: Date = new Date(),
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === null || value === undefined || value === "") return { ok: true, value: null };
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date) || (typeof value === "string" && !/^\d{4}-\d{2}-\d{2}$/.test(value))) {
    return { ok: false, error: "Data inválida. Use o formato dd/mm/aaaa." };
  }
  if (format(date, "yyyy-MM-dd") > format(today, "yyyy-MM-dd")) {
    return { ok: false, error: "A data de visualização não pode ser no futuro." };
  }
  if (date.getFullYear() < 1900) return { ok: false, error: "Data inválida." };
  return { ok: true, value: format(date, "yyyy-MM-dd") };
}

/** Review opcional: espaços nas pontas são removidos e texto vazio vira null. */
export function validateReview(raw: string): { ok: true; value: string | null } | { ok: false; error: string } {
  const value = raw.trim();
  if (value.length > REVIEW_MAX_LENGTH) {
    return { ok: false, error: `A review pode ter no máximo ${REVIEW_MAX_LENGTH} caracteres.` };
  }
  return { ok: true, value: value || null };
}

export type CatalogTarget =
  | { tipo: "serie"; seriesId: number; seriesTitle: string; seriesPoster: string | null }
  | {
      tipo: "episodio";
      seriesId: number;
      seriesTitle: string;
      seriesPoster: string | null;
      seasonNumber: number;
      episodeNumber: number;
      episodeTitle: string;
    };

export function buildCatalogacaoInsert(
  userId: string,
  target: CatalogTarget,
  fields: { nota: number | null; dataVisualizacao: string | null; review: string | null },
): TablesInsert<"catalogacoes"> {
  return {
    user_id: userId,
    tipo: target.tipo,
    tmdb_series_id: target.seriesId,
    series_title: target.seriesTitle,
    series_poster: target.seriesPoster,
    season_number: target.tipo === "episodio" ? target.seasonNumber : null,
    episode_number: target.tipo === "episodio" ? target.episodeNumber : null,
    episode_title: target.tipo === "episodio" ? target.episodeTitle : null,
    nota: fields.nota,
    data_visualizacao: fields.dataVisualizacao,
    review: fields.review,
  };
}

export function buildCatalogacaoUpdate(fields: {
  nota: number | null;
  dataVisualizacao: string | null;
  review: string | null;
}): TablesUpdate<"catalogacoes"> {
  return {
    nota: fields.nota,
    data_visualizacao: fields.dataVisualizacao,
    review: fields.review,
  };
}

/** Reconstrói o alvo do modal a partir de um registro salvo (editar ou reassistir). */
export function catalogTargetFromRow(
  row: CatalogacaoRow,
  fallback: { seriesTitle: string; seriesPoster: string | null },
): CatalogTarget {
  const seriesTitle = row.series_title || fallback.seriesTitle;
  const seriesPoster = row.series_poster ?? fallback.seriesPoster;
  if (row.tipo === "episodio" && row.season_number !== null && row.episode_number !== null) {
    return {
      tipo: "episodio",
      seriesId: row.tmdb_series_id,
      seriesTitle,
      seriesPoster,
      seasonNumber: row.season_number,
      episodeNumber: row.episode_number,
      episodeTitle: row.episode_title || `Episódio ${row.episode_number}`,
    };
  }
  return { tipo: "serie", seriesId: row.tmdb_series_id, seriesTitle, seriesPoster };
}

export type CatalogacoesListResult =
  | { ok: true; data: CatalogacaoRow[] }
  | { ok: false; message: string };

export const seriesCatalogacoesQueryOptions = (seriesId: number) =>
  queryOptions({
    queryKey: ["catalogacoes", seriesId] as const,
    queryFn: async (): Promise<CatalogacoesListResult> => {
      const { data, error } = await supabase
        .from("catalogacoes")
        .select("*")
        .eq("tmdb_series_id", seriesId)
        .order("created_at", { ascending: false });
      if (error) {
        console.error("[OpinaFlix] Falha ao buscar registros da série:", error);
        return { ok: false, message: "Não foi possível carregar seus registros agora." };
      }
      return { ok: true, data: data ?? [] };
    },
  });
