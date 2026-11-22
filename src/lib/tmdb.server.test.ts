import { afterEach, describe, expect, it, vi } from "vitest";

import { TmdbError, searchTv, tmdbFetch } from "./tmdb.server";

afterEach(() => vi.unstubAllGlobals());

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("tmdbFetch", () => {
  it("envia o Bearer Token e accept: application/json para a API v3", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ page: 1, results: [], total_pages: 0, total_results: 0 }));
    vi.stubGlobal("fetch", fetchMock);

    await tmdbFetch("token-de-teste", "/search/tv", { query: "dark", language: "pt-BR" });

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe("https://api.themoviedb.org/3/search/tv?query=dark&language=pt-BR");
    const headers = init.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer token-de-teste");
    expect(headers["accept"]).toBe("application/json");
  });

  it("não chama a rede para endpoints de filmes", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(tmdbFetch("t", "/movie/550")).rejects.toThrow();
    await expect(tmdbFetch("t", "/search/multi")).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("transforma falha de rede em erro 'network'", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(tmdbFetch("t", "/tv/1")).rejects.toMatchObject({ code: "network" });
  });

  it("transforma 401 em erro 'unauthorized' e 404 em 'not_found'", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({}, 401)).mockResolvedValueOnce(jsonResponse({}, 404)));
    await expect(tmdbFetch("t", "/tv/1")).rejects.toMatchObject({ code: "unauthorized" });
    await expect(tmdbFetch("t", "/tv/1")).rejects.toMatchObject({ code: "not_found", name: TmdbError.name });
  });
});

describe("searchTv", () => {
  it("retorna lista vazia sem erro quando não há séries", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ page: 1, results: [], total_pages: 0, total_results: 0 })));
    const result = await searchTv("t", "xyzxyz");
    expect(result).toEqual({ ok: true, data: { query: "xyzxyz", page: 1, totalPages: 0, totalResults: 0, results: [] } });
  });

  it("busca em en-US só quando alguma sinopse pt-BR vem vazia", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ page: 1, total_pages: 1, total_results: 1, results: [{ id: 9, name: "X", overview: "" }] }))
      .mockResolvedValueOnce(jsonResponse({ page: 1, total_pages: 1, total_results: 1, results: [{ id: 9, name: "X", overview: "In English" }] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchTv("t", "x");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[1]?.[0] as URL).searchParams.get("language")).toBe("en-US");
    expect(result.ok && result.data.results[0]?.overview).toBe("In English");
  });

  it("devolve erro amigável quando o token não está configurado", async () => {
    const result = await searchTv("", "dark");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("config");
  });
});
