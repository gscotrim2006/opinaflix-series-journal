import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pencil, Sparkles } from "lucide-react";

import { DiarySection } from "@/components/opinaflix/DiarySection";
import { EditProfileDialog } from "@/components/opinaflix/EditProfileDialog";
import { FavoriteSeriesSection } from "@/components/opinaflix/FavoriteSeriesSection";
import { FilmBackdrop } from "@/components/opinaflix/FilmStrip";
import { UserAvatar } from "@/components/opinaflix/UserAvatar";
import { Button } from "@/components/ui/button";
import { userCatalogedSeriesQueryOptions, userFavoritesQueryOptions } from "@/lib/favoritas";
import { profileQueryOptions } from "@/lib/profile";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil — OpinaFlix" },
      { name: "description", content: "Seu perfil no OpinaFlix com bio, 4 séries favoritas e diário de catalogações." },
      { property: "og:title", content: "Meu perfil — OpinaFlix" },
      { property: "og:description", content: "Personalize seu perfil, escolha 4 séries favoritas e acompanhe seu diário." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(userFavoritesQueryOptions(context.user.id));
    void context.queryClient.prefetchQuery(userCatalogedSeriesQueryOptions(context.user.id));
    return context.queryClient.ensureQueryData(profileQueryOptions(context.user.id));
  },
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));
  const isOnboarding = !profile?.username;
  const [editOpen, setEditOpen] = useState(isOnboarding);
  const shownName = profile?.username || user.email || "";

  return (
    <main className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <FilmBackdrop intensity="soft" animated={false} />
      <div className="relative z-10 mx-auto max-w-5xl px-4 py-8 md:px-6 md:py-12">
        {isOnboarding ? (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary/40 bg-primary/10 p-4 animate-rise-in">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="font-semibold">Falta pouco!</p>
                <p className="text-sm text-muted-foreground">
                  Escolha um nome de usuário para personalizar seu perfil no OpinaFlix.
                </p>
              </div>
            </div>
            <Button type="button" variant="brand" size="sm" onClick={() => setEditOpen(true)}>
              Completar perfil
            </Button>
          </div>
        ) : null}

        <section aria-label="Informações do perfil" className="animate-rise-in">
          <div className="flex items-center gap-4 sm:gap-6">
            <UserAvatar
              src={profile?.avatarSignedUrl}
              name={shownName}
              className="size-20 text-4xl shadow-poster sm:size-28 sm:text-5xl"
            />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <h1 className="truncate text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {profile?.username ? `@${profile.username}` : user.email}
              </h1>
              <Button type="button" variant="subtle" size="sm" onClick={() => setEditOpen(true)} className="shrink-0 sm:h-10 sm:px-4">
                <Pencil aria-hidden="true" /> Editar Perfil
              </Button>
            </div>
          </div>

          <div className="mt-6 max-w-3xl">
            <h2 className="text-sm font-medium text-muted-foreground">Bio</h2>
            {profile?.bio ? (
              <p className="mt-1.5 whitespace-pre-wrap text-base leading-relaxed text-foreground/90">
                {profile.bio}
              </p>
            ) : (
              <p className="mt-1.5 text-sm italic text-muted-foreground">
                Nenhuma bio adicionada ainda. Clique em Editar Perfil para contar que séries você curte.
              </p>
            )}
          </div>
        </section>

        <FavoriteSeriesSection userId={user.id} />
        <DiarySection userId={user.id} />
      </div>

      <EditProfileDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        userId={user.id}
        email={user.email}
        profile={profile}
        isOnboarding={isOnboarding}
      />
    </main>
  );
}
