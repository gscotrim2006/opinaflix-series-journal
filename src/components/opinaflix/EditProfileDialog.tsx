import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/profile";
import {
  BIO_MAX_LENGTH,
  normalizeUsername,
  validateAvatarFile,
  validateUsername,
} from "@/lib/validation";

import { FieldError } from "./AuthShell";
import { UserAvatar } from "./UserAvatar";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Modal para editar nome de usuário, foto e biografia do perfil (US011). */
export function EditProfileDialog({
  open,
  onOpenChange,
  userId,
  email,
  profile,
  isOnboarding,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  email: string | undefined;
  profile: Profile | null;
  isOnboarding: boolean;
  onSaved?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        {open ? (
          <EditProfileForm
            userId={userId}
            email={email}
            profile={profile}
            isOnboarding={isOnboarding}
            onCancel={() => onOpenChange(false)}
            onSaved={() => {
              onOpenChange(false);
              onSaved?.();
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function EditProfileForm({
  userId,
  email,
  profile,
  isOnboarding,
  onCancel,
  onSaved,
}: {
  userId: string;
  email: string | undefined;
  profile: Profile | null;
  isOnboarding: boolean;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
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

    const cleanUsername = normalizeUsername(username);
    if (cleanUsername !== profile?.username) {
      const { data: taken } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", cleanUsername)
        .neq("id", userId)
        .maybeSingle();
      if (taken) {
        setSaving(false);
        setErrors({ username: "Esse nome de usuário já está em uso. Escolha outro." });
        return;
      }
    }

    let avatarPath = profile?.avatar_url ?? null;
    const oldPath = avatarPath;
    if (file) {
      const ext = EXTENSIONS[file.type] ?? "jpg";
      const path = `${userId}/avatar-${Date.now()}.${ext}`;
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

    const cleanBio = bio.trim().slice(0, BIO_MAX_LENGTH);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: userId, username: cleanUsername, bio: cleanBio || null, avatar_url: avatarPath });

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
    await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
    setSaving(false);
    toast.success("Perfil salvo!");
    onSaved();
  }

  const avatarSrc = preview ?? profile?.avatarSignedUrl ?? null;
  const shownName = normalizeUsername(username) || email || "";

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <DialogHeader className="text-left">
        <DialogTitle className="font-brand text-2xl text-primary">
          {isOnboarding ? "Completar perfil" : "Editar Perfil"}
        </DialogTitle>
        <DialogDescription className="text-muted-foreground">
          {isOnboarding
            ? "Escolha seu nome de usuário para começar. Foto e bio são opcionais."
            : "Atualize seu nome de usuário, foto de perfil e biografia."}
        </DialogDescription>
      </DialogHeader>

      <div className="flex items-center gap-4">
        <div className="relative">
          <UserAvatar src={avatarSrc} name={shownName} className="size-20 text-4xl shadow-poster" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Trocar foto de perfil"
          >
            <Camera className="size-4" aria-hidden="true" />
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
          <p className="truncate font-semibold">
            {normalizeUsername(username) ? `@${normalizeUsername(username)}` : "[nome de usuário]"}
          </p>
          <p className="text-xs text-muted-foreground">JPG, PNG ou WEBP, até 2 MB.</p>
          {file ? <p className="mt-0.5 text-xs text-primary-glow">Nova foto pronta para salvar.</p> : null}
          <FieldError id="edit-avatar-error" message={errors.avatar} />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="edit-username">Nome de usuário</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-field-placeholder">@</span>
          <Input
            id="edit-username"
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/\s/g, "").toLowerCase())}
            maxLength={21}
            autoComplete="username"
            placeholder="seunome"
            className="pl-7"
            aria-invalid={Boolean(errors.username)}
            aria-describedby="edit-username-help"
          />
        </div>
        <p id="edit-username-help" className="text-xs text-muted-foreground">
          3 a 20 caracteres: letras minúsculas, números, ponto e sublinhado.
        </p>
        <FieldError id="edit-username-error" message={errors.username} />
      </div>

      <div className="grid gap-2">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="edit-bio">Bio</Label>
          <span className="text-xs text-muted-foreground">
            {bio.length}/{BIO_MAX_LENGTH}
          </span>
        </div>
        <Textarea
          id="edit-bio"
          value={bio}
          onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX_LENGTH))}
          rows={4}
          placeholder="Conte que tipo de série você curte…"
          className="border-border bg-secondary text-foreground placeholder:text-muted-foreground"
        />
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" variant="brand" disabled={saving}>
          {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {isOnboarding ? "Salvar e começar" : "Salvar alterações"}
        </Button>
      </DialogFooter>
    </form>
  );
}