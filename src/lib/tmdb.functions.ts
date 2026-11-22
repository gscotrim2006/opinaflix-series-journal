import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getTvDetails, getTvSeason, searchTv } from "./tmdb.server";

const searchInput = z.object({
  query: z.string().trim().min(1).max(100),
  page: z.number().int().min(1).max(500).default(1),
});

export const searchSeries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { query: string; page?: number }) => searchInput.parse(data))
  .handler(async ({ data }) => {
    const token = process.env["TMDB_API_TOKEN"] ?? "";
    return searchTv(token, data.query, data.page);
  });

const detailsInput = z.object({ seriesId: z.number().int().positive() });

export const getSeriesDetails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { seriesId: number }) => detailsInput.parse(data))
  .handler(async ({ data }) => {
    const token = process.env["TMDB_API_TOKEN"] ?? "";
    return getTvDetails(token, data.seriesId);
  });

const seasonInput = z.object({
  seriesId: z.number().int().positive(),
  seasonNumber: z.number().int().min(0).max(500),
});

export const getSeasonEpisodes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { seriesId: number; seasonNumber: number }) => seasonInput.parse(data))
  .handler(async ({ data }) => {
    const token = process.env["TMDB_API_TOKEN"] ?? "";
    return getTvSeason(token, data.seriesId, data.seasonNumber);
  });
