import { cn } from "@/lib/utils";

const FRAME_W = 150;
const GAP = 26;
const UNIT = FRAME_W + GAP; // 176 — casa com a animação film-drift
const HEIGHT = 150;
const HOLE_STEP = 22;

interface FilmStripProps {
  frames?: number;
  animated?: boolean;
  className?: string;
}

/** Faixa de filme em SVG (furos + quadros), desenhada com os tokens do tema. */
export function FilmStrip({ frames = 10, animated = false, className }: FilmStripProps) {
  const count = animated ? frames * 2 : frames;
  const width = count * UNIT;
  const holes = Math.ceil(width / HOLE_STEP);

  return (
    <svg
      viewBox={`0 0 ${frames * UNIT} ${HEIGHT}`}
      preserveAspectRatio="xMinYMid slice"
      className={cn("block", className)}
      aria-hidden="true"
    >
      <g className={animated ? "animate-film-drift" : undefined}>
        <rect x={0} y={0} width={width} height={HEIGHT} className="fill-film-strip" />
        {Array.from({ length: holes }, (_, i) => (
          <g key={i} className="fill-film-hole">
            <rect x={i * HOLE_STEP + 6} y={8} width={11} height={14} rx={2.5} />
            <rect x={i * HOLE_STEP + 6} y={HEIGHT - 22} width={11} height={14} rx={2.5} />
          </g>
        ))}
        {Array.from({ length: count }, (_, i) => (
          <rect
            key={i}
            x={i * UNIT + GAP / 2}
            y={32}
            width={FRAME_W}
            height={HEIGHT - 64}
            className="fill-film-frame"
          />
        ))}
      </g>
    </svg>
  );
}

/** Duas faixas diagonais atrás do conteúdo, como nos protótipos. */
export function FilmBackdrop({
  className,
  intensity = "strong",
  animated = true,
}: {
  className?: string;
  intensity?: "strong" | "soft";
  animated?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        intensity === "soft" ? "opacity-25" : "opacity-90",
        className,
      )}
    >
      <div className="absolute -right-[20%] -top-[6%] w-[95%] min-w-[720px] rotate-[24deg]">
        <FilmStrip frames={8} animated={animated} className="h-28 w-full md:h-36" />
      </div>
      <div className="absolute -bottom-[4%] -left-[22%] w-[95%] min-w-[720px] rotate-[24deg]">
        <FilmStrip frames={8} animated={animated} className="h-28 w-full md:h-36" />
      </div>
    </div>
  );
}
