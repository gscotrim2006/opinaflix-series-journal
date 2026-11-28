import { describe, expect, it } from "vitest";

import { formatDiaryEpisodeBadge, sortDiaryEntries } from "./diario";
import {
  buildFavoriteUpsert,
  dedupeCatalogedSeries,
  mapFavoritesToSlots,
  type FavoriteRow,
} from "./favoritas";

function makeFav(posicao: number, seriesId: number, title: string): FavoriteRow {
  return {
    id: `f-${posicao}`,
    user_id: "u1",
    posicao,
    tmdb_series_id: seriesId,
    series_title: title,
    series_poster: null,
    created_at: "2026-11-28T10:00:00Z",
    updated_at: "2026-11-28T10:00:00Z",
  };
}

describe("4 séries favoritas (US012)", () => {
  it("mapeia exatamente 4 posições fixas (1 a 4) com slots vazios onde não há escolha", () => {
    const slots = mapFavoritesToSlots([makeFav(3, 1399, "Game of Thrones"), makeFav(1, 70523, "Dark")]);
    expect(slots.map((s) => s.posicao)).toEqual([1, 2, 3, 4]);
    expect(slots[0]?.item?.series_title).toBe("Dark");
    expect(slots[1]?.item).toBeNull();
    expect(slots[2]?.item?.series_title).toBe("Game of Thrones");
    expect(slots[3]?.item).toBeNull();
  });

  it("valida posição entre 1 e 4 ao montar o salvamento", () => {
    const valid = buildFavoriteUpsert("u1", 4, { tmdbSeriesId: 70523, seriesTitle: " Dark ", seriesPoster: null });
    expect(valid).toEqual({
      user_id: "u1",
      posicao: 4,
      tmdb_series_id: 70523,
      series_title: "Dark",
      series_poster: null,
    });
    expect(() => buildFavoriteUpsert("u1", 0, { tmdbSeriesId: 70523, seriesTitle: "Dark", seriesPoster: null })).toThrow();
    expect(() => buildFavoriteUpsert("u1", 5, { tmdbSeriesId: 70523, seriesTitle: "Dark", seriesPoster: null })).toThrow();
    expect(() => buildFavoriteUpsert("u1", 1, { tmdbSeriesId: 70523, seriesTitle: "   ", seriesPoster: null })).toThrow();
  });

  it("agrupa catalogações em séries únicas preservando a última nota da série completa", () => {
    const options = dedupeCatalogedSeries([
      { tmdb_series_id: 70523, series_title: "Dark", series_poster: null, tipo: "episodio", nota: 10 },
      { tmdb_series_id: 70523, series_title: "Dark", series_poster: "https://image.tmdb.org/t/p/w500/d.jpg", tipo: "serie", nota: 9 },
      { tmdb_series_id: 1396, series_title: "Breaking Bad", series_poster: null, tipo: "episodio", nota: 8 },
    ]);
    expect(options).toEqual([
      { tmdbSeriesId: 70523, seriesTitle: "Dark", seriesPoster: "https://image.tmdb.org/t/p/w500/d.jpg", latestNota: 9 },
      { tmdbSeriesId: 1396, seriesTitle: "Breaking Bad", seriesPoster: null, latestNota: null },
    ]);
  });
});

describe("Diário de catalogações (US013)", () => {
  it("formata etiqueta de episódio com temporada e número em dois dígitos", () => {
    expect(formatDiaryEpisodeBadge(1, 1)).toBe("Episódio (T01E01)");
    expect(formatDiaryEpisodeBadge(3, 12)).toBe("Episódio (T03E12)");
    expect(formatDiaryEpisodeBadge(0, 2)).toBe("Episódio (Especial E02)");
  });

  it("ordena por data_visualizacao decrescente e deixa sem data por último por created_at", () => {
    const rows = [
      { id: "sem-data-antigo", data_visualizacao: null, created_at: "2026-11-10T10:00:00Z" },
      { id: "data-antiga", data_visualizacao: "2026-11-01", created_at: "2026-11-28T10:00:00Z" },
      { id: "sem-data-recente", data_visualizacao: null, created_at: "2026-11-25T10:00:00Z" },
      { id: "data-recente-1", data_visualizacao: "2026-11-27", created_at: "2026-11-27T08:00:00Z" },
      { id: "data-recente-2", data_visualizacao: "2026-11-27", created_at: "2026-11-27T18:00:00Z" },
    ];
    expect(sortDiaryEntries(rows).map((r) => r.id)).toEqual([
      "data-recente-2",
      "data-recente-1",
      "data-antiga",
      "sem-data-recente",
      "sem-data-antigo",
    ]);
  });
});