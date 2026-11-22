import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { FilmBackdrop } from "@/components/opinaflix/FilmStrip";
import { FieldError } from "@/components/opinaflix/AuthShell";
import { SectionTitle } from "@/components/opinaflix/SectionTitle";
import { UserAvatar } from "@/components/opinaflix/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions } from "@/lib/profile";
import {
  BIO_MAX_LENGTH,
  normalizeUsername,
  validateAvatarFile,
  validateUsername,
} from "@/lib/validation";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil — OpinaFlix" },
      { name: "description", content: "Configure seu nome de usuário, foto e bio no OpinaFlix." },
      { property: "og:title", content: "Meu perfil — OpinaFlix" },
      { property: "og:description", content: "Personalize sua identidade no OpinaFlix." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQueryOptions(context.user.id)),
  component: ProfilePage,
});

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const isOnboarding = !profile?.username;
  const [username, setUsername] = useState(profile?.username ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ username?: string; avatar?: string }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0];
    e.target.value = "";
    if (!chosen) return;
    const error = validateAvatarFile(chosen);
    if (error) {
      setErrors((prev) => ({ ...prev, avatar: error }));
      return;
    }
    setErrors(({ avatar: _ignored, ...rest }) => rest);
    setFile(chosen);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const usernameError = validateUsername(username);
    if (usernameError) {
      setErrors((prev) => ({ ...prev, username: usernameError }));
      return;
    }
    setErrors({});
    setSaving(true);

    let avatarPath = profile?.avatar_url ?? null;
    const oldPath = avatarPath;
    if (file) {
      const ext = EXTENSIONS[file.type] ?? "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        setSaving(false);
        setErrors({ avatar: "Não foi possível enviar a foto. Tente outra imagem." });
        return;
      }
      avatarPath = path;
    }

    const cleanUsername = normalizeUsername(username);
    const cleanBio = bio.trim().slice(0, BIO_MAX_LENGTH);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, username: cleanUsername, bio: cleanBio || null, avatar_url: avatarPath });

    if (error) {
      setSaving(false);
      if (file && avatarPath) void supabase.storage.from("avatars").remove([avatarPath]);
      if (error.code === "23505") {
        setErrors({ username: "Esse nome de usuário já está em uso. Escolha outro." });
      } else {
        toast.error("Não foi possível salvar seu perfil. Tente novamente.");
      }
      return;
    }

    if (file && oldPath && oldPath !== avatarPath) {
      void supabase.storage.from("avatars").remove([oldPath]);
    }
    setFile(null);
    setUsername(cleanUsername);
    await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
    setSaving(false);
    toast.success("Perfil salvo!");
    if (isOnboarding) navigate({ to: "/busca", search: {} });
  }

  const avatarSrc = preview ?? profile?.avatarSignedUrl ?? null;
  const shownName = normalizeUsername(username) || user.email || "";

  return (
    <main className="relative overflow-hidden">
      <FilmBackdrop intensity="soft" animated={false} />
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-10 md:px-6 md:py-14">
        {isOnboarding ? (
          <div className="mb-8 flex items-start gap-3 rounded-md border border-primary/40 bg-primary/10 p-4 animate-rise-in">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-semibold">Falta pouco!</p>
              <p className="text-sm text-muted-foreground">
                Escolha um nome de usuário para começar a usar o OpinaFlix. Foto e bio são opcionais.
              </p>
            </div>
          </div>
        ) : null}

        <SectionTitle as="h1" highlight="Perfil" rest="configuração" />

        <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-8">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative">
              <UserAvatar src={avatarSrc} name={shownName} className="size-28 text-5xl shadow-poster" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Trocar foto de perfil"
              >
                <Camera className="size-5" aria-hidden="true" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFile}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-2xl font-semibold">
                {normalizeUsername(username) ? `@${normalizeUsername(username)}` : "[nome de usuário]"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">JPG, PNG ou WEBP, até 2 MB.</p>
              {file ? <p className="mt-1 text-sm text-primary-glow">Nova foto selecionada — salve para aplicar.</p> : null}
              <FieldError id="avatar-error" message={errors.avatar} />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="username" className="text-base">Nome de usuário</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-field-placeholder">@</span>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s/g, "").toLowerCase())}
                maxLength={21}
                autoComplete="username"
                placeholder="seunome"
                className="pl-7"
                aria-invalid={Boolean(errors.username)}
                aria-describedby="username-help"
              />
            </div>
            <p id="username-help" className="text-xs text-muted-foreground">
              3 a 20 caracteres: letras minúsculas, números, ponto e sublinhado.
            </p>
            <FieldError id="username-error" message={errors.username} />
          </div>

          <div className="grid gap-2">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="bio" className="text-base">Bio</Label>
              <span className="text-xs text-muted-foreground">
                {bio.length}/{BIO_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX_LENGTH))}
              rows={4}
              placeholder="Conte que tipo de série você curte…"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="brand" size="xl" disabled={saving} className="min-w-40">
              {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {isOnboarding ? "Salvar e começar" : "Salvar perfil"}
            </Button>
          </div>
        </form>
      </div>
    </main>
  );
}
