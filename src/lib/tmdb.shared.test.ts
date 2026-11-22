import { describe, expect, it } from "vitest";

import {
  isAllowedTvEndpoint,
  mapDetails,
  mapSearchResponse,
  mapSeason,
  pickOverview,
  type RawTvSearchResponse,
} from "./tmdb.shared";

describe("escopo estrito de séries", () => {
  it("permite somente /search/tv, /tv/{id} e /tv/{id}/season/{n}", () => {
    expect(isAllowedTvEndpoint("/search/tv")).toBe(true);
    expect(isAllowedTvEndpoint("/tv/1399")).toBe(true);
    expect(isAllowedTvEndpoint("/tv/1399/season/2")).toBe(true);
  });

  it("recusa endpoints de filmes e busca mista", () => {
    expect(isAllowedTvEndpoint("/movie/550")).toBe(false);
    expect(isAllowedTvEndpoint("/search/movie")).toBe(false);
    expect(isAllowedTvEndpoint("/search/multi")).toBe(false);
    expect(isAllowedTvEndpoint("/trending/all/day")).toBe(false);
  });
});

describe("fallback de sinopse pt-BR → en-US", () => {
  it("usa en-US só quando a sinopse em pt-BR vem vazia", () => {
    expect(pickOverview("Sinopse em português", "English overview")).toBe("Sinopse em português");
    expect(pickOverview("", "English overview")).toBe("English overview");
    expect(pickOverview("   ", "English overview")).toBe("English overview");
  });

  it("aplica o fallback por série nos resultados da busca", () => {
    const pt: RawTvSearchResponse = {
      page: 1,
      total_pages: 1,
      total_results: 2,
      results: [
        { id: 1, name: "Dark", overview: "Uma criança desaparece.", first_air_date: "2017-12-01", poster_path: "/dark.jpg" },
        { id: 2, name: "Obscura", overview: "", first_air_date: "", poster_path: null },
      ],
    };
    const en: RawTvSearchResponse = {
      ...pt,
      results: [{ id: 2, name: "Obscure", overview: "An English synopsis." }],
    };
    const page = mapSearchResponse("dark", pt, en);
    expect(page.results[0]?.overview).toBe("Uma criança desaparece.");
    expect(page.results[1]?.overview).toBe("An English synopsis.");
  });
});

describe("mapeamento dos detalhes", () => {
  it("monta pôster w500, ano e número de temporadas", () => {
    const details = mapDetails(
      {
        id: 1399,
        name: "A Guerra dos Tronos",
        overview: "",
        first_air_date: "2011-04-17",
        number_of_seasons: 8,
        poster_path: "/got.jpg",
        genres: [{ id: 1, name: "Drama" }],
      },
      { id: 1399, name: "Game of Thrones", overview: "Seven noble families." },
    );
    expect(details.posterUrl).toBe("https://image.tmdb.org/t/p/w500/got.jpg");
    expect(details.year).toBe(2011);
    expect(details.numberOfSeasons).toBe(8);
    expect(details.genres).toEqual(["Drama"]);
    expect(details.overview).toBe("Seven noble families.");
  });

  it("aplica o fallback por episódio na temporada", () => {
    const season = mapSeason(
      1,
      { id: 10, name: "Temporada 1", season_number: 1, episodes: [{ id: 5, episode_number: 1, name: "Piloto", overview: "" }] },
      { id: 10, name: "Season 1", season_number: 1, episodes: [{ id: 5, episode_number: 1, name: "Pilot", overview: "It begins." }] },
    );
    expect(season.episodes[0]?.overview).toBe("It begins.");
    expect(season.episodes[0]?.name).toBe("Piloto");
  });
});
