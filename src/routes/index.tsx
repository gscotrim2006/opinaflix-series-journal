import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { BookOpenCheck, Search, Tv } from "lucide-react";

import { FilmBackdrop } from "@/components/opinaflix/FilmStrip";
import { Logo } from "@/components/opinaflix/Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { landingPathFor } from "@/lib/profile";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OpinaFlix — o diário das suas séries e minisséries" },
      {
        name: "description",
        content:
          "Encontre, catalogue e acompanhe séries e minisséries num diário simples, visual e sem curva de aprendizado.",
      },
      { property: "og:title", content: "OpinaFlix — o diário das suas séries e minisséries" },
      {
        property: "og:description",
        content: "Só séries. Simples de usar, bonito de ver. Crie sua conta e comece seu diário.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: Tv, title: "Só séries", text: "Séries e minisséries, sem filmes misturados." },
  { icon: Search, title: "Busca direta", text: "Digite o nome e pronto: pôster, ano e sinopse." },
  { icon: BookOpenCheck, title: "Sem manual", text: "Tudo onde você espera encontrar." },
];

function Index() {
  const navigate = useNavigate();

  // Quem já está logado (inclusive ao voltar do Google) vai direto para o app.
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!active || !user) return;
      navigate({ to: await landingPathFor(user.id), replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-hero">
      <FilmBackdrop />
      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <Logo className="animate-rise-in text-7xl md:text-9xl" />
        <p className="mt-6 max-w-md animate-rise-in text-lg text-foreground/90 md:text-xl [animation-delay:80ms]">
          O diário das suas <span className="font-semibold text-primary-glow">séries</span> e
          minisséries. Simples assim.
        </p>
        <div className="mt-9 flex w-full max-w-xs animate-rise-in flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center [animation-delay:160ms]">
          <Button asChild variant="brand" size="xl" className="sm:w-44">
            <Link to="/cadastro">Criar conta</Link>
          </Button>
          <Button asChild variant="subtle" size="xl" className="sm:w-44">
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
        <ul className="mt-14 grid w-full animate-rise-in gap-3 sm:grid-cols-3 [animation-delay:240ms]">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="rounded-md border border-border bg-popover/80 p-4 text-left backdrop-blur-sm"
            >
              <Icon className="size-5 text-primary" aria-hidden="true" />
              <p className="mt-2 font-semibold">{title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </div>
      <footer className="relative z-10 pb-6 text-center text-xs text-muted-foreground">
        Dados de séries fornecidos pelo TMDB.
      </footer>
    </main>
  );
}
