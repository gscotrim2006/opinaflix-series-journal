import { Link } from "@tanstack/react-router";
import { Star, Tv } from "lucide-react";

import type { SeriesSummary } from "@/lib/tmdb.shared";

export function PosterImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-muted text-muted-foreground ${className ?? ""}`}>
        <Tv className="size-10" aria-hidden="true" />
        <span className="sr-only">Sem pôster</span>
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className ?? ""}`} />;
}

export function SeriesCard({ series, index = 0 }: { series: SeriesSummary; index?: number }) {
  return (
    <Link
      to="/serie/$id"
      params={{ id: String(series.id) }}
      search={{}}
      className="group flex animate-rise-in flex-col focus-visible:outline-none"
      style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-sm bg-muted shadow-poster ring-0 ring-primary transition group-hover:-translate-y-1 group-hover:ring-2 group-focus-visible:ring-2">
        <PosterImage src={series.posterUrl} alt={`Pôster de ${series.name}`} className="size-full" />
        {series.rating ? (
          <span className="absolute right-1.5 top-1.5 flex items-center gap-1 rounded-sm bg-header/85 px-1.5 py-0.5 text-xs font-semibold backdrop-blur">
            <Star className="size-3 fill-star text-star" aria-hidden="true" />
            {series.rating.toFixed(1)}
          </span>
        ) : null}
      </div>
      <p className="mt-2 line-clamp-2 font-semibold leading-snug group-hover:text-primary-glow">{series.name}</p>
      <p className="text-sm text-muted-foreground">{series.year ?? "Ano desconhecido"}</p>
      <p className="mt-1 line-clamp-3 text-xs text-muted-foreground/90">
        {series.overview || "Sinopse indisponível."}
      </p>
    </Link>
  );
}
