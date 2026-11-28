/**
 * Regras e consulta paginada do Diário de catalogações (US013).
 */
import { infiniteQueryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { CatalogacaoRow } from "./catalogacao";

export const DIARY_PAGE_SIZE = 10;

/** Etiqueta clara diferenciando episódio no Diário: "Episódio (T01E01)" ou "Episódio (Especial E01)". */
export function formatDiaryEpisodeBadge(seasonNumber: number, episodeNumber: number): string {
  const ep = `E${String(episodeNumber).padStart(2, "0")}`;
  if (seasonNumber === 0) return `Episódio (Especial ${ep})`;
  const season = `T${String(seasonNumber).padStart(2, "0")}`;
  return `Episódio (${season}${ep})`;
}

/**
 * Ordenação do Diário: data_visualizacao mais recente primeiro,
 * registros sem data por último e desempate por created_at decrescente.
 */
export function sortDiaryEntries<T extends Pick<CatalogacaoRow, "data_visualizacao" | "created_at">>(
  rows: readonly T[],
): T[] {
  return [...rows].sort((a, b) => {
    if (a.data_visualizacao && b.data_visualizacao) {
      if (a.data_visualizacao !== b.data_visualizacao) {
        return b.data_visualizacao.localeCompare(a.data_visualizacao);
      }
    } else if (a.data_visualizacao && !b.data_visualizacao) {
      return -1;
    } else if (!a.data_visualizacao && b.data_visualizacao) {
      return 1;
    }
    return b.created_at.localeCompare(a.created_at);
  });
}

export type DiaryPage = {
  items: CatalogacaoRow[];
  total: number;
  nextPage: number | null;
};

export const diaryInfiniteQueryOptions = (userId: string) =>
  infiniteQueryOptions({
    queryKey: ["catalogacoes", "diario", userId] as const,
    initialPageParam: 0,
    getNextPageParam: (lastPage: DiaryPage) => lastPage.nextPage,
    queryFn: async ({ pageParam }): Promise<DiaryPage> => {
      const from = pageParam * DIARY_PAGE_SIZE;
      const to = from + DIARY_PAGE_SIZE - 1;
      const { data, error, count } = await supabase
        .from("catalogacoes")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("data_visualizacao", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .range(from, to);
      if (error) {
        console.error("[OpinaFlix] Falha ao carregar diário:", error);
        throw new Error("Não foi possível carregar seu diário agora.");
      }
      const items = data ?? [];
      const total = count ?? items.length;
      const loaded = from + items.length;
      return { items, total, nextPage: loaded < total ? pageParam + 1 : null };
    },
  });