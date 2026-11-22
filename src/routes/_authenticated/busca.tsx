import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Loader2, RefreshCw, Search, SearchX, Tv, WifiOff } from "lucide-react";

import { SectionTitle } from "@/components/opinaflix/SectionTitle";
import { SeriesCard } from "@/components/opinaflix/SeriesCard";
import { StateMessage } from "@/components/opinaflix/StateMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { searchQueryOptions } from "@/lib/series-queries";

type BuscaSearch = { q?: string; page?: number };

export const Route = createFileRoute("/_authenticated/busca")({
  validateSearch: (search: Record<string, unknown>): BuscaSearch => {
    const out: BuscaSearch = {};
    const q = typeof search["q"] === "string" ? search["q"].trim().slice(0, 100) : "";
    if (q) out.q = q;
    const page = Number(search["page"]);
    if (Number.isInteger(page) && page > 1 && page <= 500) out.page = page;
    return out;
  },
  loaderDeps: ({ search }) => ({ q: search.q, page: search.page ?? 1 }),
  loader: ({ context, deps }) => {
    if (deps.q) void context.queryClient.prefetchQuery(searchQueryOptions(deps.q, deps.page));
  },
  head: () => ({
    meta: [
      { title: "Buscar séries — OpinaFlix" },
      { name: "description", content: "Pesquise séries e minisséries pelo nome e veja pôster, ano e sinopse." },
      { property: "og:title", content: "Buscar séries — OpinaFlix" },
      { property: "og:description", content: "Encontre qualquer série ou minissérie pelo nome." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SearchPage,
});

const SUGGESTIONS = ["Breaking Bad", "Dark", "The Last of Us", "Chernobyl", "Sintonia"];

function SearchPage() {
  const { q, page = 1 } = Route.useSearch();
  const navigate = useNavigate({ from: "/busca" });
  const [text, setText] = useState(q ?? "");

  useEffect(() => setText(q ?? ""), [q]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    navigate({ search: value ? { q: value } : {} });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <SectionTitle as="h1" highlight="Buscar" rest="séries e minisséries" />
      <form onSubmit={submit} role="search" className="mt-5 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-field-placeholder" aria-hidden="true" />
          <Input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={100}
            placeholder="Digite o nome de uma série…"
            aria-label="Nome da série"
            className="h-12 pl-10 text-base"
            autoFocus
          />
        </div>
        <Button type="submit" variant="brand" className="h-12 px-6">
          Buscar
        </Button>
      </form>

      <section className="mt-8" aria-live="polite">
        {q ? (
          <Suspense key={`${q}-${page}`} fallback={<ResultsSkeleton />}>
            <Results query={q} page={page} />
          </Suspense>
        ) : (
          <StateMessage icon={Tv} title="O que você quer assistir hoje?">
            <p>Busque pelo nome em português ou no original.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <Button key={s} variant="subtle" size="sm" onClick={() => navigate({ search: { q: s } })}>
                  {s}
                </Button>
              ))}
            </div>
          </StateMessage>
        )}
      </section>
    </main>
  );
}

function Results({ query, page }: { query: string; page: number }) {
  const { data: result, isFetching } = useSuspenseQuery(searchQueryOptions(query, page));
  const queryClient = useQueryClient();
  const navigate = useNavigate({ from: "/busca" });

  if (!result.ok) {
    return (
      <StateMessage
        icon={result.error.code === "network" ? WifiOff : SearchX}
        tone="error"
        title="Não foi possível buscar agora"
        action={
          <Button
            variant="subtle"
            disabled={isFetching}
            onClick={() => void queryClient.refetchQueries({ queryKey: searchQueryOptions(query, page).queryKey })}
          >
            {isFetching ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
            Tentar novamente
          </Button>
        }
      >
        {result.error.message}
      </StateMessage>
    );
  }

  const { results, totalResults, totalPages } = result.data;
  if (results.length === 0) {
    return (
      <StateMessage icon={SearchX} title="Nenhuma série encontrada">
        Não achamos séries para “{query}”. Confira a grafia ou tente o nome original.
      </StateMessage>
    );
  }

  const goTo = (p: number) => navigate({ search: p > 1 ? { q: query, page: p } : { q: query } });

  return (
    <>
      <p className="mb-5 text-sm text-muted-foreground">
        {totalResults === 1 ? "1 série encontrada" : `${totalResults.toLocaleString("pt-BR")} séries encontradas`} para “
        <span className="text-foreground">{query}</span>”
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {results.map((series, i) => (
          <SeriesCard key={series.id} series={series} index={i} />
        ))}
      </div>
      {totalPages > 1 ? (
        <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Páginas de resultado">
          <Button variant="subtle" size="sm" disabled={page <= 1} onClick={() => goTo(page - 1)}>
            <ChevronLeft aria-hidden="true" /> Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {page} de {Math.min(totalPages, 500)}
          </span>
          <Button variant="subtle" size="sm" disabled={page >= Math.min(totalPages, 500)} onClick={() => goTo(page + 1)}>
            Próxima <ChevronRight aria-hidden="true" />
          </Button>
        </nav>
      ) : null}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" aria-label="Carregando resultados">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[2/3] w-full rounded-sm bg-muted" />
          <Skeleton className="mt-2 h-4 w-3/4 bg-muted" />
          <Skeleton className="mt-1.5 h-3 w-1/3 bg-muted" />
        </div>
      ))}
    </div>
  );
}
