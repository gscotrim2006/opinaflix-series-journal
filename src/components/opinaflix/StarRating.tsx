import { useState, type KeyboardEvent } from "react";
import { Star } from "lucide-react";

import { formatStars, notaToStars } from "@/lib/catalogacao";
import { cn } from "@/lib/utils";

/** Seletor de 0,5 a 5 estrelas. Clique na metade esquerda = meia estrela. */
export function StarRating({
  value,
  onChange,
  className,
}: {
  value: number | null;
  onChange: (stars: number | null) => void;
  className?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const current = value ?? 0;
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = Math.min(5, current + 0.5);
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = Math.max(0.5, current - 0.5);
    else if (event.key === "Home") next = 0.5;
    else if (event.key === "End") next = 5;
    else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onChange(null);
      return;
    }
    if (next !== null) {
      event.preventDefault();
      onChange(next);
      const target = event.currentTarget.querySelector<HTMLButtonElement>(`[data-step="${next}"]`);
      target?.focus();
    }
  }

  const focusStep = value ?? 0.5;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        role="radiogroup"
        aria-label="Nota em estrelas"
        className="flex"
        onKeyDown={handleKey}
        onMouseLeave={() => setHover(null)}
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const fill = shown >= n ? 100 : shown >= n - 0.5 ? 50 : 0;
          return (
            <span key={n} className="relative size-9 shrink-0 sm:size-10">
              <Star className="absolute inset-0 size-full text-muted-foreground/50" strokeWidth={1.5} aria-hidden="true" />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill}%` }} aria-hidden="true">
                <Star className="size-9 fill-star text-star sm:size-10" strokeWidth={1.5} />
              </span>
              {([n - 0.5, n] as const).map((step, half) => (
                <button
                  key={step}
                  type="button"
                  role="radio"
                  data-step={step}
                  aria-checked={value === step}
                  aria-label={formatStars(step)}
                  tabIndex={step === focusStep ? 0 : -1}
                  onMouseEnter={() => setHover(step)}
                  onFocus={() => setHover(null)}
                  onClick={() => onChange(value === step ? null : step)}
                  className={cn(
                    "absolute inset-y-0 w-1/2 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    half === 0 ? "left-0" : "right-0",
                  )}
                />
              ))}
            </span>
          );
        })}
      </div>
      <span className="min-w-24 text-sm text-muted-foreground" aria-live="polite">
        {formatStars(hover ?? value)}
      </span>
    </div>
  );
}

/** Exibição somente leitura das estrelas a partir da nota (1–10) do banco. */
export function StarDisplay({ nota, className }: { nota: number | null; className?: string }) {
  const stars = notaToStars(nota);
  if (stars === null) {
    return <span className={cn("text-sm text-muted-foreground", className)}>Sem nota</span>;
  }
  return (
    <div className={cn("inline-flex items-center gap-2", className)} aria-label={formatStars(stars)}>
      <div className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => {
          const fill = stars >= n ? 100 : stars >= n - 0.5 ? 50 : 0;
          return (
            <span key={n} className="relative size-4 shrink-0">
              <Star className="absolute inset-0 size-full text-muted-foreground/45" strokeWidth={1.5} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill}%` }}>
                <Star className="size-4 fill-star text-star" strokeWidth={1.5} />
              </span>
            </span>
          );
        })}
      </div>
      <span className="text-sm font-medium text-foreground">
        {stars.toLocaleString("pt-BR", { minimumFractionDigits: stars % 1 ? 1 : 0 })}
      </span>
    </div>
  );
}
