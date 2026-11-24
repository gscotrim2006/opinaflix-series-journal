import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Suspense, useState } from "react";
import { ArrowLeft, BookmarkPlus, CalendarDays, Clock, Clapperboard, Layers, RefreshCw, Star, Tv, WifiOff } from "lucide-react";

import { CatalogarDialog, type CatalogDialogState } from "@/components/opinaflix/CatalogarDialog";
import { PosterImage } from "@/components/opinaflix/SeriesCard";
import { SectionTitle } from "@/components/opinaflix/SectionTitle";
import { SeriesRecordsSection, SeriesRecordsSkeleton } from "@/components/opinaflix/SeriesRecordsSection";
import { StateMessage } from "@/components/opinaflix/StateMessage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { catalogTargetFromRow, seriesCatalogacoesQueryOptions } from "@/lib/catalogacao";
import { seasonQueryOptions, seriesDetailsQueryOptions } from "@/lib/series-queries";
import { statusLabel, type SeasonSummary } from "@/lib/tmdb.shared";
import { cn } from "@/lib/utils";

type SerieSearch = { temporada?: number };

export const Route = createFileRoute("/_authenticated/serie/$id")({
  validateSearch: (search: Record<string, unknown>): SerieSearch => {
    const n = Number(search["temporada"]);
    return Number.isInteger(n) && n >= 0 && n <= 500 ? { temporada: n } : {};
  },
  params: {
    parse: (raw) => {
      const id = Number(raw.id);
      if (!Number.isInteger(id) || id <= 0) throw notFound();
      return { id: String(id) };
    },
    stringify: (p) => ({ id: p.id }),
  },
  loader: ({ context, params }) => {
    const seriesId = Number(params.id);
    void context.queryClient.prefetchQuery(seriesCatalogacoesQueryOptions(seriesId));
    return context.queryClient.ensureQueryData(seriesDetailsQueryOptions(seriesId));
  },
  head: ({ loaderData }) => {
    const ok = loaderData?.ok ? loaderData.data : null;
    const title = ok ? `${ok.name}${ok.year ? ` (${ok.year})` : ""} — OpinaFlix` : "Série — OpinaFlix";
    const description = ok?.overview ? ok.overview.slice(0, 155) : "Detalhes, temporadas e episódios da série no OpinaFlix.";
    const meta = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "video.tv_show" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (ok?.posterUrl) {
      meta.push({ property: "og:image", content: ok.posterUrl }, { name: "twitter:image", content: ok.posterUrl });
    }
    return { meta };
  },
  pendingComponent: DetailsSkeleton,
  component: SeriesPage,
});

function defaultSeason(seasons: SeasonSummary[]): number | null {
  const regular = seasons.find((s) => s.seasonNumber >= 1);
  return regular?.seasonNumber ?? seasons[0]?.seasonNumber ?? null;
}

function SeriesPage() {
  const { id } = Route.useParams();
  const { temporada } = Route.useSearch();
  const seriesId = Number(id);
  const { data: result, isFetching } = useSuspenseQuery(seriesDetailsQueryOptions(seriesId));
  const queryClient = useQueryClient();
  const navigate = useNavigate({ from: "/serie/$id" });
  const [dialogState, setDialogState] = useState<CatalogDialogState | null>(null);

  if (!result.ok) {
    return (
      <main className="mx-auto max-w-6xl px-4 md:px-6">
        <StateMessage
          icon={result.error.code === "not_found" ? Tv : WifiOff}
          tone="error"
          title={result.error.code === "not_found" ? "Série não encontrada" : "Não foi possível carregar a série"}
          action={
            <div className="flex gap-2">
              <Button asChild variant="subtle">
                <Link to="/busca" search={{}}>
                  <ArrowLeft aria-hidden="true" /> Voltar à busca
                </Link>
              </Button>
              {result.error.code !== "not_found" ? (
                <Button
                  variant="brand"
                  disabled={isFetching}
                  onClick={() => void queryClient.refetchQueries({ queryKey: seriesDetailsQueryOptions(seriesId).queryKey })}
                >
                  <RefreshCw aria-hidden="true" /> Tentar novamente
                </Button>
              ) : null}
            </div>
          }
        >
          {result.error.message}
        </StateMessage>
      </main>
    );
  }

  const s = result.data;
  const seasons = [...s.seasons].sort((a, b) => (a.seasonNumber === 0 ? 1 : b.seasonNumber === 0 ? -1 : a.seasonNumber - b.seasonNumber));
  const selected =
    temporada !== undefined && seasons.some((x) => x.seasonNumber === temporada) ? temporada : defaultSeason(seasons);
  const years = s.year ? (s.lastYear && s.lastYear !== s.year && !s.inProduction ? `${s.year}–${s.lastYear}` : String(s.year)) : null;

  return (
    <main>
      <section className="relative overflow-hidden">
        {s.backdropUrl ? (
          <img src={s.backdropUrl} alt="" aria-hidden="true" className="absolute inset-0 size-full object-cover opacity-25 blur-sm" />
        ) : null}
        <div className="bg-poster-fade absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-[260px_1fr] md:px-6 md:py-12">
          <div className="animate-rise-in">
            <PosterImage src={s.posterUrl} alt={`Pôster de ${s.name}`} className="aspect-[2/3] w-44 rounded-sm shadow-poster md:w-full" />
          </div>
          <div className="animate-rise-in [animation-delay:80ms]">
            <Link to="/busca" search={{}} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden="true" /> Busca
            </Link>
            <h1 className="mt-2 font-brand text-4xl text-foreground md:text-6xl">{s.name}</h1>
            {s.originalName !== s.name ? <p className="mt-1 text-muted-foreground">{s.originalName}</p> : null}
            {s.tagline ? <p className="mt-3 italic text-primary-glow">{s.tagline}</p> : null}

            <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              {years ? (
                <li className="flex items-center gap-1.5"><CalendarDays className="size-4 text-primary" aria-hidden="true" />{years}</li>
              ) : null}
              <li className="flex items-center gap-1.5">
                <Layers className="size-4 text-primary" aria-hidden="true" />
                {s.numberOfSeasons === 1 ? "1 temporada" : `${s.numberOfSeasons} temporadas`}
              </li>
              <li className="flex items-center gap-1.5">
                <Clapperboard className="size-4 text-primary" aria-hidden="true" />
                {s.numberOfEpisodes === 1 ? "1 episódio" : `${s.numberOfEpisodes} episódios`}
              </li>
              {s.rating ? (
                <li className="flex items-center gap-1.5 font-semibold">
                  <Star className="size-4 fill-star text-star" aria-hidden="true" />{s.rating.toFixed(1)}
                </li>
              ) : null}
              {s.status ? <li className="rounded-sm bg-secondary px-2 py-0.5 text-xs">{statusLabel(s.status)}</li> : null}
            </ul>

            {s.genres.length ? (
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Gêneros">
                {s.genres.map((g) => (
                  <li key={g} className="rounded-full border border-primary/50 px-3 py-0.5 text-sm text-primary-glow">{g}</li>
                ))}
              </ul>
            ) : null}

            <h2 className="mt-6 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Sinopse</h2>
            <p className="mt-2 max-w-2xl leading-relaxed text-foreground/90">{s.overview || "Sinopse indisponível para esta série."}</p>

            <Button
              variant="brand"
              size="lg"
              className="mt-6"
              onClick={() =>
                setDialogState({
                  mode: "create",
                  target: { tipo: "serie", seriesId, seriesTitle: s.name, seriesPoster: s.posterUrl },
                })
              }
            >
              <BookmarkPlus aria-hidden="true" /> Catalogar Série
            </Button>
          </div>
        </div>
      </section>

      <Suspense fallback={<SeriesRecordsSkeleton />}>
        <SeriesRecordsSection
          seriesId={seriesId}
          onEdit={(row) =>
            setDialogState({
              mode: "edit",
              row,
              target: catalogTargetFromRow(row, { seriesTitle: s.name, seriesPoster: s.posterUrl }),
            })
          }
          onRewatch={(row) =>
            setDialogState({
              mode: "create",
              rewatch: true,
              target: catalogTargetFromRow(row, { seriesTitle: s.name, seriesPoster: s.posterUrl }),
            })
          }
        />
      </Suspense>

      <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
        <SectionTitle highlight="Temporadas" rest="e episódios" />
        {seasons.length === 0 || selected === null ? (
          <p className="mt-4 text-muted-foreground">Ainda não há temporadas cadastradas para esta série.</p>
        ) : (
          <>
            <div className="scrollbar-none mt-4 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Temporadas">
              {seasons.map((season) => (
                <button
                  key={season.seasonNumber}
                  type="button"
                  role="tab"
                  aria-selected={season.seasonNumber === selected}
                  onClick={() => navigate({ search: { temporada: season.seasonNumber }, replace: true, resetScroll: false })}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-1.5 text-sm transition-colors",
                    season.seasonNumber === selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary text-secondary-foreground hover:border-primary/60",
                  )}
                >
                  {season.seasonNumber === 0 ? "Especiais" : season.name || `Temporada ${season.seasonNumber}`}
                </button>
              ))}
            </div>
            <Suspense key={selected} fallback={<EpisodesSkeleton />}>
              <EpisodeList
                seriesId={seriesId}
                seasonNumber={selected}
                onCatalog={(ep) =>
                  setDialogState({
                    mode: "create",
                    target: {
                      tipo: "episodio",
                      seriesId,
                      seriesTitle: s.name,
                      seriesPoster: s.posterUrl,
                      seasonNumber: selected,
                      episodeNumber: ep.episodeNumber,
                      episodeTitle: ep.name,
                    },
                  })
                }
              />
            </Suspense>
          </>
        )}
      </section>

      <CatalogarDialog state={dialogState} onOpenChange={(open) => !open && setDialogState(null)} />
    </main>
  );
}

function formatDate(date: string | null): string | null {
  if (!date) return null;
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function EpisodeList({
  seriesId,
  seasonNumber,
  onCatalog,
}: {
  seriesId: number;
  seasonNumber: number;
  onCatalog: (episode: { episodeNumber: number; name: string }) => void;
}) {
  const { data: result, isFetching } = useSuspenseQuery(seasonQueryOptions(seriesId, seasonNumber));
  const queryClient = useQueryClient();

  if (!result.ok) {
    return (
      <StateMessage
        icon={WifiOff}
        tone="error"
        title="Não foi possível carregar os episódios"
        action={
          <Button
            variant="subtle"
            disabled={isFetching}
            onClick={() => void queryClient.refetchQueries({ queryKey: seasonQueryOptions(seriesId, seasonNumber).queryKey })}
          >
            <RefreshCw aria-hidden="true" /> Tentar novamente
          </Button>
        }
      >
        {result.error.message}
      </StateMessage>
    );
  }

  const { episodes, overview } = result.data;
  return (
    <div className="mt-4">
      {overview ? <p className="mb-5 max-w-3xl text-sm text-muted-foreground">{overview}</p> : null}
      {episodes.length === 0 ? (
        <p className="text-muted-foreground">Nenhum episódio cadastrado nesta temporada.</p>
      ) : (
        <ol className="grid gap-3">
          {episodes.map((ep, i) => {
            const date = formatDate(ep.airDate);
            return (
              <li
                key={ep.id}
                className="grid animate-rise-in gap-4 rounded-md border border-border bg-card p-3 sm:grid-cols-[200px_1fr]"
                style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
              >
                <PosterImage src={ep.stillUrl} alt={`Cena de ${ep.name}`} className="aspect-video w-full rounded-sm" />
                <div className="min-w-0">
                  <p className="font-semibold">
                    <span className="mr-2 font-brand text-lg text-primary">E{String(ep.episodeNumber).padStart(2, "0")}</span>
                    {ep.name}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {date ? <span className="flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden="true" />{date}</span> : null}
                    {ep.runtime ? <span className="flex items-center gap-1"><Clock className="size-3.5" aria-hidden="true" />{ep.runtime} min</span> : null}
                    {ep.rating ? <span className="flex items-center gap-1"><Star className="size-3.5 fill-star text-star" aria-hidden="true" />{ep.rating.toFixed(1)}</span> : null}
                  </p>
                  <p className="mt-2 line-clamp-3 text-sm text-foreground/85">{ep.overview || "Sinopse indisponível."}</p>
                  <Button
                    variant="subtle"
                    size="sm"
                    className="mt-3"
                    onClick={() => onCatalog({ episodeNumber: ep.episodeNumber, name: ep.name })}
                    aria-label={`Catalogar episódio ${ep.episodeNumber}: ${ep.name}`}
                  >
                    <BookmarkPlus aria-hidden="true" /> Catalogar Episódio
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function EpisodesSkeleton() {
  return (
    <div className="mt-4 grid gap-3">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="grid gap-4 rounded-md border border-border bg-card p-3 sm:grid-cols-[200px_1fr]">
          <Skeleton className="aspect-video w-full bg-muted" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-1/2 bg-muted" />
            <Skeleton className="h-3 w-1/4 bg-muted" />
            <Skeleton className="h-3 w-full bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[260px_1fr] md:px-6">
      <Skeleton className="aspect-[2/3] w-44 bg-muted md:w-full" />
      <div className="space-y-4">
        <Skeleton className="h-12 w-2/3 bg-muted" />
        <Skeleton className="h-4 w-1/3 bg-muted" />
        <Skeleton className="h-24 w-full bg-muted" />
      </div>
    </div>
  );
}
