import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Search, Trash2, Tv } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  buildFavoriteUpsert,
  type CatalogedSeriesOption,
  type FavoritePosition,
  type FavoriteRow,
} from "@/lib/favoritas";
import { searchQueryOptions } from "@/lib/series-queries";

import { PosterImage } from "./SeriesCard";
import { StarDisplay } from "./StarRating";

type PickCandidate = {
  tmdbSeriesId: number;
  seriesTitle: string;
  seriesPoster: string | null;
};

/** Modal para escolher, substituir ou remover uma série favorita em uma posição (1 a 4). */
export function FavoritePickerDialog({
  posicao,
  currentItem,
  allFavorites,
  catalogedSeries,
  userId,
  onClose,
}: {
  posicao: FavoritePosition | null;
  currentItem: FavoriteRow | null;
  allFavorites: readonly FavoriteRow[];
  catalogedSeries: readonly CatalogedSeriesOption[];
  userId: string;
  onClose: () => void;
}) {
  return (
    <Dialog open={posicao !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[90vh] flex-col border-border bg-card sm:max-w-xl">
        {posicao !== null ? (
          <PickerBody
            key={`${posicao}-${currentItem?.tmdb_series_id ?? "empty"}`}
            posicao={posicao}
            currentItem={currentItem}
            allFavorites={allFavorites}
            catalogedSeries={catalogedSeries}
            userId={userId}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({
  posicao,
  currentItem,
  allFavorites,
  catalogedSeries,
  userId,
  onClose,
}: {
  posicao: FavoritePosition;
  currentItem: FavoriteRow | null;
  allFavorites: readonly FavoriteRow[];
  catalogedSeries: readonly CatalogedSeriesOption[];
  userId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"catalogadas" | "tmdb">(catalogedSeries.length > 0 ? "catalogadas" : "tmdb");
  const [localFilter, setLocalFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const takenPositions = new Map<number, number>();
  for (const fav of allFavorites) {
    if (fav.posicao !== posicao) takenPositions.set(fav.tmdb_series_id, fav.posicao);
  }

  const tmdbSearch = useQuery({
    ...searchQueryOptions(submittedSearch, 1),
    enabled: submittedSearch.trim().length > 0,
  });

  const saveFavorite = useMutation({
    mutationFn: async (candidate: PickCandidate) => {
      const payload = buildFavoriteUpsert(userId, posicao, candidate);
      const { error } = await supabase
        .from("series_favoritas")
        .upsert(payload, { onConflict: "user_id,posicao" });
      if (error) {
        if (error.code === "23505") {
          throw new Error("Esta série já está em outra posição das suas favoritas.");
        }
        console.error("[OpinaFlix] Falha ao salvar favorita:", error);
        throw new Error("Não foi possível salvar sua série favorita agora.");
      }
      return candidate;
    },
    onSuccess: async (candidate) => {
      await queryClient.invalidateQueries({ queryKey: ["series_favoritas", userId] });
      toast.success("Série favorita salva!", { description: `Posição ${posicao} · ${candidate.seriesTitle}` });
      onClose();
    },
    onError: (e) => setErrorMsg(e instanceof Error ? e.message : "Erro ao salvar favorita."),
  });

  const removeFavorite = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("series_favoritas").delete().eq("id", id);
      if (error) {
        console.error("[OpinaFlix] Falha ao remover favorita:", error);
        throw new Error("Não foi possível remover a favorita agora.");
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["series_favoritas", userId] });
      toast.success("Favorita removida!", { description: `Posição ${posicao} liberada.` });
      onClose();
    },
    onError: (e) => setErrorMsg(e instanceof Error ? e.message : "Erro ao remover favorita."),
  });

  const busy = saveFavorite.isPending || removeFavorite.isPending;
  const filteredCataloged = localFilter.trim()
    ? catalogedSeries.filter((s) => s.seriesTitle.toLowerCase().includes(localFilter.trim().toLowerCase()))
    : catalogedSeries;

  function handleTmdbSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = searchInput.trim();
    if (!clean) return;
    setErrorMsg(null);
    setSubmittedSearch(clean);
  }

  return (
    <>
      <DialogHeader className="text-left">
        <DialogTitle className="font-brand text-2xl text-primary">
          {currentItem ? `Trocar favorita · Posição ${posicao}` : `Escolher favorita · Posição ${posicao}`}
        </DialogTitle>
        <DialogDescription className="text-muted-foreground">
          Selecione uma série já catalogada ou busque qualquer série no catálogo do TMDB.
        </DialogDescription>
      </DialogHeader>

      <Tabs value={tab} onValueChange={(v) => setTab(v as "catalogadas" | "tmdb")} className="flex min-h-0 flex-1 flex-col gap-3">
        <TabsList className="grid w-full grid-cols-2 bg-secondary">
          <TabsTrigger value="catalogadas">Minhas catalogadas ({catalogedSeries.length})</TabsTrigger>
          <TabsTrigger value="tmdb">Buscar no TMDB</TabsTrigger>
        </TabsList>

        <TabsContent value="catalogadas" className="mt-0 flex min-h-0 flex-1 flex-col gap-3">
          {catalogedSeries.length > 4 ? (
            <Input
              value={localFilter}
              onChange={(e) => setLocalFilter(e.target.value)}
              placeholder="Filtrar entre suas séries catalogadas…"
              aria-label="Filtrar séries catalogadas"
            />
          ) : null}

          <div className="max-h-72 overflow-y-auto pr-1">
            {catalogedSeries.length === 0 ? (
              <div className="rounded-md border border-dashed border-border bg-background/50 p-6 text-center text-sm text-muted-foreground">
                <Tv className="mx-auto mb-2 size-7 text-muted-foreground/70" aria-hidden="true" />
                Você ainda não catalogou nenhuma série. Use a aba <strong>Buscar no TMDB</strong> para escolher sua favorita.
              </div>
            ) : filteredCataloged.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma série catalogada com esse nome.</p>
            ) : (
              <ul className="grid gap-2">
                {filteredCataloged.map((series) => {
                  const otherPos = takenPositions.get(series.tmdbSeriesId);
                  const isCurrent = currentItem?.tmdb_series_id === series.tmdbSeriesId;
                  return (
                    <li key={series.tmdbSeriesId}>
                      <button
                        type="button"
                        disabled={busy || otherPos !== undefined}
                        onClick={() => {
                          setErrorMsg(null);
                          saveFavorite.mutate(series);
                        }}
                        className="flex w-full items-center gap-3 rounded-md border border-border bg-background/60 p-2 text-left transition hover:border-primary/60 hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <PosterImage src={series.seriesPoster} alt="" className="aspect-[2/3] w-10 shrink-0 rounded-sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">{series.seriesTitle}</p>
                          {series.latestNota !== null ? <StarDisplay nota={series.latestNota} className="mt-0.5" /> : null}
                        </div>
                        {otherPos !== undefined ? (
                          <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
                            Posição {otherPos}
                          </span>
                        ) : isCurrent ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary-glow">
                            <Check className="size-3.5" aria-hidden="true" /> Atual
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="tmdb" className="mt-0 flex min-h-0 flex-1 flex-col gap-3">
          <form onSubmit={handleTmdbSubmit} className="flex gap-2">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Digite o nome de uma série…"
              aria-label="Buscar série no TMDB"
            />
            <Button type="submit" variant="brand" disabled={tmdbSearch.isFetching || !searchInput.trim()}>
              {tmdbSearch.isFetching ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Search aria-hidden="true" />}
              Buscar
            </Button>
          </form>

          <div className="max-h-72 overflow-y-auto pr-1">
            {!submittedSearch ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Busque uma série ou minissérie pelo nome para adicioná-la à posição {posicao}.
              </p>
            ) : tmdbSearch.isFetching ? (
              <div className="grid gap-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-md bg-muted" />
                ))}
              </div>
            ) : !tmdbSearch.data?.ok ? (
              <p className="py-6 text-center text-sm text-destructive">
                {tmdbSearch.data?.error.message ?? "Não foi possível consultar o TMDB agora."}
              </p>
            ) : tmdbSearch.data.data.results.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma série encontrada.</p>
            ) : (
              <ul className="grid gap-2">
                {tmdbSearch.data.data.results.map((series) => {
                  const otherPos = takenPositions.get(series.id);
                  const isCurrent = currentItem?.tmdb_series_id === series.id;
                  return (
                    <li key={series.id}>
                      <button
                        type="button"
                        disabled={busy || otherPos !== undefined}
                        onClick={() => {
                          setErrorMsg(null);
                          saveFavorite.mutate({
                            tmdbSeriesId: series.id,
                            seriesTitle: series.name,
                            seriesPoster: series.posterUrl,
                          });
                        }}
                        className="flex w-full items-center gap-3 rounded-md border border-border bg-background/60 p-2 text-left transition hover:border-primary/60 hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <PosterImage src={series.posterUrl} alt="" className="aspect-[2/3] w-10 shrink-0 rounded-sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">{series.name}</p>
                          <p className="text-xs text-muted-foreground">{series.year ?? "Ano desconhecido"}</p>
                        </div>
                        {otherPos !== undefined ? (
                          <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
                            Posição {otherPos}
                          </span>
                        ) : isCurrent ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary-glow">
                            <Check className="size-3.5" aria-hidden="true" /> Atual
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {errorMsg ? (
        <p role="alert" className="rounded-sm border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorMsg}
        </p>
      ) : null}

      <DialogFooter className="gap-2 sm:justify-between">
        {currentItem ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:bg-destructive/15 hover:text-destructive"
            disabled={busy}
            onClick={() => {
              setErrorMsg(null);
              removeFavorite.mutate(currentItem.id);
            }}
          >
            {removeFavorite.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
            Remover favorita
          </Button>
        ) : <span />}
        <Button type="button" variant="subtle" onClick={onClose} disabled={busy}>
          Fechar
        </Button>
      </DialogFooter>
    </>
  );
}