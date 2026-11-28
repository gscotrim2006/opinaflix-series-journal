import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, RefreshCw, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  mapFavoritesToSlots,
  userCatalogedSeriesQueryOptions,
  userFavoritesQueryOptions,
  type FavoritePosition,
} from "@/lib/favoritas";

import { FavoritePickerDialog } from "./FavoritePickerDialog";
import { SectionTitle } from "./SectionTitle";
import { PosterImage } from "./SeriesCard";
import { StarDisplay } from "./StarRating";
import { StateMessage } from "./StateMessage";

/** Vitrine das 4 séries favoritas do perfil (US012). */
export function FavoriteSeriesSection({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const { data: favResult, isPending, isFetching } = useQuery(userFavoritesQueryOptions(userId));
  const { data: catalogedSeries = [] } = useQuery(userCatalogedSeriesQueryOptions(userId));
  const [activeSlot, setActiveSlot] = useState<FavoritePosition | null>(null);

  const favorites = favResult?.ok ? favResult.data : [];
  const slots = mapFavoritesToSlots(favorites);
  const ratingBySeries = new Map(catalogedSeries.map((s) => [s.tmdbSeriesId, s.latestNota]));
  const activeItem = activeSlot ? (slots.find((s) => s.posicao === activeSlot)?.item ?? null) : null;

  return (
    <section aria-labelledby="favoritas-titulo" className="mt-10">
      <div id="favoritas-titulo">
        <SectionTitle highlight="Séries" rest="Favoritas" />
      </div>

      {isPending ? (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((pos) => (
            <Skeleton key={pos} className="aspect-[2/3] w-full rounded-sm bg-muted" />
          ))}
        </div>
      ) : !favResult?.ok ? (
        <StateMessage
          icon={WifiOff}
          tone="error"
          title="Não foi possível carregar suas favoritas"
          action={
            <Button
              variant="subtle"
              disabled={isFetching}
              onClick={() => void queryClient.refetchQueries({ queryKey: ["series_favoritas", userId] })}
            >
              <RefreshCw aria-hidden="true" /> Tentar novamente
            </Button>
          }
        >
          {favResult?.message ?? "Tente novamente em instantes."}
        </StateMessage>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {slots.map(({ posicao, item }) => {
            if (!item) {
              return (
                <button
                  key={posicao}
                  type="button"
                  onClick={() => setActiveSlot(posicao)}
                  aria-label={`Adicionar série favorita na posição ${posicao}`}
                  className="group flex aspect-[2/3] flex-col items-center justify-center gap-2 rounded-sm border-2 border-dashed border-border bg-card/45 p-4 text-muted-foreground transition hover:border-primary/70 hover:bg-card/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary transition group-hover:scale-105 group-hover:bg-primary group-hover:text-primary-foreground">
                    <Plus className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium">Adicionar</span>
                  <span className="text-xs text-muted-foreground">Posição {posicao}</span>
                </button>
              );
            }

            const nota = ratingBySeries.get(item.tmdb_series_id) ?? null;

            return (
              <div key={posicao} className="flex flex-col">
                <div className="relative">
                  <Link
                    to="/serie/$id"
                    params={{ id: String(item.tmdb_series_id) }}
                    search={{}}
                    className="group block focus-visible:outline-none"
                  >
                    <div className="aspect-[2/3] overflow-hidden rounded-sm bg-muted shadow-poster ring-0 ring-primary transition group-hover:-translate-y-1 group-hover:ring-2 group-focus-visible:ring-2">
                      <PosterImage src={item.series_poster} alt={`Pôster de ${item.series_title}`} className="size-full" />
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveSlot(posicao)}
                    aria-label={`Trocar favorita da posição ${posicao}: ${item.series_title}`}
                    className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-header/85 px-2.5 py-1 text-xs font-medium text-header-foreground backdrop-blur transition hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Pencil className="size-3" aria-hidden="true" /> Trocar
                  </button>
                </div>
                <Link
                  to="/serie/$id"
                  params={{ id: String(item.tmdb_series_id) }}
                  search={{}}
                  className="mt-2 line-clamp-1 text-sm font-semibold text-foreground transition hover:text-primary-glow"
                >
                  {item.series_title}
                </Link>
                {nota !== null ? <StarDisplay nota={nota} className="mt-1" /> : null}
              </div>
            );
          })}
        </div>
      )}

      <FavoritePickerDialog
        posicao={activeSlot}
        currentItem={activeItem}
        allFavorites={favorites}
        catalogedSeries={catalogedSeries}
        userId={userId}
        onClose={() => setActiveSlot(null)}
      />
    </section>
  );
}