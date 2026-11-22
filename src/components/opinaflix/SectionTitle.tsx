import { cn } from "@/lib/utils";

/** Título no estilo dos protótipos: palavra de destaque em laranja + complemento. */
export function SectionTitle({
  highlight,
  rest,
  as: Tag = "h2",
  className,
}: {
  highlight: string;
  rest?: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  return (
    <Tag className={cn("flex items-baseline gap-2", className)}>
      <span className="font-brand text-2xl text-primary md:text-3xl">{highlight}</span>
      {rest ? <span className="text-lg font-normal text-foreground md:text-xl">{rest}</span> : null}
    </Tag>
  );
}
