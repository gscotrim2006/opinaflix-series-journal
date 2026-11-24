import { describe, expect, it } from "vitest";

import {
  buildCatalogacaoInsert,
  buildCatalogacaoUpdate,
  catalogTargetFromRow,
  formatCatalogacaoDate,
  formatEpisodeCode,
  notaToStars,
  parseIsoDateLocal,
  starsToNota,
  validateDataVisualizacao,
  validateReview,
  type CatalogacaoRow,
} from "./catalogacao";

describe("escala de estrelas ↔ nota do banco", () => {
  it("converte 0,5 a 5 estrelas em 1 a 10", () => {
    expect(starsToNota(0.5)).toBe(1);
    expect(starsToNota(1)).toBe(2);
    expect(starsToNota(1.5)).toBe(3);
    expect(starsToNota(3.5)).toBe(7);
    expect(starsToNota(5)).toBe(10);
  });

  it("permite catalogar sem nota", () => {
    expect(starsToNota(null)).toBeNull();
    expect(notaToStars(null)).toBeNull();
  });

  it("recusa valores fora da escala", () => {
    expect(() => starsToNota(0)).toThrow();
    expect(() => starsToNota(5.5)).toThrow();
    expect(() => starsToNota(2.25)).toThrow();
  });

  it("converte a nota do banco de volta em estrelas", () => {
    expect(notaToStars(1)).toBe(0.5);
    expect(notaToStars(7)).toBe(3.5);
    expect(notaToStars(10)).toBe(5);
  });
});

describe("data de visualização", () => {
  const today = new Date(2026, 10, 23);

  it("é opcional", () => {
    expect(validateDataVisualizacao(null, today)).toEqual({ ok: true, value: null });
    expect(validateDataVisualizacao("", today)).toEqual({ ok: true, value: null });
  });

  it("aceita hoje e datas passadas no formato aaaa-mm-dd", () => {
    expect(validateDataVisualizacao(new Date(2026, 10, 23), today)).toEqual({ ok: true, value: "2026-11-23" });
    expect(validateDataVisualizacao("2024-02-29", today)).toEqual({ ok: true, value: "2024-02-29" });
  });

  it("recusa datas no futuro e formatos inválidos", () => {
    expect(validateDataVisualizacao(new Date(2026, 10, 24), today).ok).toBe(false);
    expect(validateDataVisualizacao("23/11/2026", today).ok).toBe(false);
    expect(validateDataVisualizacao("2026-13-01", today).ok).toBe(false);
  });
});

describe("review", () => {
  it("é opcional e aceita até 2000 caracteres", () => {
    expect(validateReview("   ")).toEqual({ ok: true, value: null });
    expect(validateReview(" Ótima série ")).toEqual({ ok: true, value: "Ótima série" });
    expect(validateReview("a".repeat(2000)).ok).toBe(true);
    expect(validateReview("a".repeat(2001)).ok).toBe(false);
  });
});

describe("registro da catalogação", () => {
  const fields = { nota: 8, dataVisualizacao: "2026-11-20", review: null };

  it("série completa não leva temporada nem episódio", () => {
    const row = buildCatalogacaoInsert(
      "u1",
      { tipo: "serie", seriesId: 70523, seriesTitle: "Dark", seriesPoster: null },
      fields,
    );
    expect(row).toMatchObject({ user_id: "u1", tipo: "serie", tmdb_series_id: 70523, season_number: null, episode_number: null, nota: 8 });
  });

  it("episódio guarda temporada, número e título", () => {
    const row = buildCatalogacaoInsert(
      "u1",
      { tipo: "episodio", seriesId: 70523, seriesTitle: "Dark", seriesPoster: null, seasonNumber: 1, episodeNumber: 3, episodeTitle: "Passado e Presente" },
      fields,
    );
    expect(row).toMatchObject({ tipo: "episodio", season_number: 1, episode_number: 3, episode_title: "Passado e Presente" });
  });

  it("monta atualização de nota, data e review (incluindo limpeza)", () => {
    expect(buildCatalogacaoUpdate({ nota: 9, dataVisualizacao: "2026-11-20", review: "Reassisti" })).toEqual({
      nota: 9,
      data_visualizacao: "2026-11-20",
      review: "Reassisti",
    });
    expect(buildCatalogacaoUpdate({ nota: null, dataVisualizacao: null, review: null })).toEqual({
      nota: null,
      data_visualizacao: null,
      review: null,
    });
  });
});

describe("formatação e reconstrução de registros salvos", () => {
  it("formata código de episódio regular e especial", () => {
    expect(formatEpisodeCode(1, 3)).toBe("T1 E03");
    expect(formatEpisodeCode(0, 1)).toBe("Especial E01");
  });

  it("converte data ISO em Date local sem deslocar o dia", () => {
    const d = parseIsoDateLocal("2026-11-20");
    expect(d?.getFullYear()).toBe(2026);
    expect(d?.getMonth()).toBe(10);
    expect(d?.getDate()).toBe(20);
    expect(parseIsoDateLocal("2026-02-30")).toBeUndefined();
    expect(parseIsoDateLocal(null)).toBeUndefined();
    expect(formatCatalogacaoDate("2026-11-20")).toContain("2026");
    expect(formatCatalogacaoDate(null)).toBeNull();
  });

  it("reconstrói alvo de série e de episódio para editar ou reassistir", () => {
    const base: CatalogacaoRow = {
      id: "r1",
      user_id: "u1",
      created_at: "2026-11-20T12:00:00Z",
      updated_at: "2026-11-20T12:00:00Z",
      tipo: "serie",
      tmdb_series_id: 70523,
      series_title: "Dark",
      series_poster: null,
      season_number: null,
      episode_number: null,
      episode_title: null,
      nota: 8,
      data_visualizacao: "2026-11-20",
      review: "Excelente",
    };
    const fallback = { seriesTitle: "Dark", seriesPoster: "https://image.tmdb.org/t/p/w500/p.jpg" };
    expect(catalogTargetFromRow(base, fallback)).toEqual({
      tipo: "serie",
      seriesId: 70523,
      seriesTitle: "Dark",
      seriesPoster: fallback.seriesPoster,
    });
    expect(
      catalogTargetFromRow(
        { ...base, tipo: "episodio", season_number: 2, episode_number: 5, episode_title: "Achados e Perdidos" },
        fallback,
      ),
    ).toEqual({
      tipo: "episodio",
      seriesId: 70523,
      seriesTitle: "Dark",
      seriesPoster: fallback.seriesPoster,
      seasonNumber: 2,
      episodeNumber: 5,
      episodeTitle: "Achados e Perdidos",
    });
  });
});
