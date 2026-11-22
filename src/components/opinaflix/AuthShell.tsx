import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

import { FilmBackdrop } from "./FilmStrip";
import { Logo } from "./Logo";

/** Moldura das telas de acesso (login/cadastro), fiel ao protótipo de login. */
export function AuthShell({ title, subtitle, children, footer }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-hero px-4 py-12">
      <FilmBackdrop />
      <div className="relative z-10 w-full max-w-sm animate-rise-in">
        <Link to="/" className="mb-8 block text-center" aria-label="OpinaFlix — início">
          <Logo className="text-6xl md:text-7xl" />
        </Link>
        <div className="rounded-lg border border-border bg-popover/85 p-6 shadow-poster backdrop-blur-md">
          <h1 className="text-xl font-semibold">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-5">{children}</div>
        </div>
        {footer ? <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div> : null}
      </div>
    </main>
  );
}

export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      ou
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-destructive">
      {message}
    </p>
  );
}
