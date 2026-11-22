import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function StateMessage({
  icon: Icon,
  title,
  children,
  action,
  tone = "neutral",
}: {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: "neutral" | "error";
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="mx-auto flex max-w-md flex-col items-center py-16 text-center animate-rise-in"
    >
      <span
        className={
          tone === "error"
            ? "flex size-14 items-center justify-center rounded-full bg-destructive/15 text-destructive"
            : "flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary"
        }
      >
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <p className="mt-4 text-lg font-semibold">{title}</p>
      {children ? <div className="mt-1 text-sm text-muted-foreground">{children}</div> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
