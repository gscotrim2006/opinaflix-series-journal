import { Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { BookOpen, CalendarDays, Clapperboard, Loader2, RefreshCw, Search, Tv, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCatalogacaoDate } from "@/lib/catalogacao";
import { diaryInfiniteQueryOptions, formatDiaryEpisodeBadge } from "@/lib/diario";

import { SectionTitle } from "./SectionTitle";
import { PosterImage } from "./SeriesCard";
import { StarDisplay } from "./StarRating";
import { StateMessage } from "./StateMessage";

/** Diário cronológico das catalogações do usuário (US013). */
export function DiarySection({ userId }: { userId: string }) {
  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    isFetching,
  } = useInfiniteQuery(diaryInfiniteQueryOptions(userId));

  const entries = data?.pages.flatMap((page) => page.items) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  return (
    <section aria-labelledby="diario-titulo" className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div id="diario-titulo">
          <SectionTitle highlight="Diário" rest="de catalogações" />
        </div>
        {!isPending && !isError && total > 0 ? (
          <span className="text-sm text-muted-foreground">
            {total === 1 ? "1 registro" : `${total} registros`}
          </span>
        ) : null}
      </div>

      {isPending ? (
        <div className="mt-4 grid gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-4 rounded-md border border-border bg-card p-4">
              <Skeleton className="aspect-[2/3] w-14 shrink-0 rounded-sm bg-muted" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-48 bg-muted" />
                <Skeleton className="h-4 w-36 bg-muted" />
                <Skeleton className="h-4 w-3/4 bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <StateMessage
          icon={WifiOff}
          tone="error"
          title="Não foi possível carregar seu diário"
          action={
            <Button variant="subtle" disabled={isFetching} onClick={() => void refetch()}>
              <RefreshCw aria-hidden="true" /> Tentar novamente
            </Button>
          }
        >
          {error instanceof Error ? error.message : "Verifique sua conexão e tente novamente."}
        </StateMessage>
      ) : entries.length === 0 ? (
        <StateMessage
          icon={BookOpen}
          title="Seu diário ainda está vazio"
          action={
            <Button asChild variant="brand">
              <Link to="/busca" search={{}}>
                <Search aria-hidden="true" /> Buscar séries
              </Link>
            </Button>
          }
        >
          Catalogar séries e episódios faz seu histórico de visualizações aparecer aqui em ordem cronológica.
        </StateMessage>
      ) : (
        <>
          <ul className="mt-4 grid gap-3">
            {entries.map((row) => {
              const isEpisode =
                row.tipo === "episodio" && row.season_number !== null && row.episode_number !== null;
              const watchedDate = formatCatalogacaoDate(row.data_visualizacao);
              const title = row.series_title || `Série #${row.tmdb_series_id}`;

              return (
                <li
                  key={row.id}
                  className="rounded-md border border-border bg-card transition hover:border-primary/55"
                >
                  <Link
                    to="/serie/$id"
                    params={{ id: String(row.tmdb_series_id) }}
                    search={isEpisode && row.season_number !== null ? { temporada: row.season_number } : {}}
                    className="group flex items-start gap-3.5 rounded-md p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-4 sm:p-4"
                  >
                    <PosterImage
                      src={row.series_poster}
                      alt={`Pôster de ${title}`}
                      className="aspect-[2/3] w-14 shrink-0 rounded-sm shadow-poster sm:w-16"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="truncate text-base font-semibold leading-snug text-foreground group-hover:text-primary-glow sm:text-lg">
                          {title}
                        </h3>
                        <StarDisplay nota={row.nota} className="shrink-0" />
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {isEpisode ? (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                              <Clapperboard className="size-3.5 text-primary" aria-hidden="true" />
                              {formatDiaryEpisodeBadge(row.season_number!, row.episode_number!)}
                            </span>
                            {row.episode_title ? (
                              <span className="truncate text-sm text-foreground/85">{row.episode_title}</span>
                            ) : null}
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary-glow">
                            <Tv className="size-3.5" aria-hidden="true" /> Série Completa
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <CalendarDays className="size-3.5" aria-hidden="true" />
                          {watchedDate ?? "Sem data"}
                        </span>
                      </div>

                      {row.review ? (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-foreground/85">
                          {row.review}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {hasNextPage ? (
            <div className="mt-6 flex justify-center">
              <Button
                type="button"
                variant="subtle"
                disabled={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                {isFetchingNextPage ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                Carregar mais
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}