import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("font-brand select-none text-primary", className)}>
      Opina<span className="text-primary-glow">flix</span>
    </span>
  );
}
