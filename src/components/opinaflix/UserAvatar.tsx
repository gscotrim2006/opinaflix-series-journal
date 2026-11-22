import { UserRound } from "lucide-react";

import { cn } from "@/lib/utils";

export function UserAvatar({
  src,
  name,
  className,
}: {
  src: string | null | undefined;
  name: string | null | undefined;
  className?: string;
}) {
  const initial = name?.trim().charAt(0).toUpperCase();
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent font-brand text-accent-foreground ring-2 ring-background",
        className,
      )}
    >
      {src ? (
        <img src={src} alt={name ? `Foto de ${name}` : "Foto de perfil"} className="size-full object-cover" />
      ) : initial ? (
        <span aria-hidden="true">{initial}</span>
      ) : (
        <UserRound aria-hidden="true" className="size-1/2" />
      )}
    </span>
  );
}
