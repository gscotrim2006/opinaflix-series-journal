import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

import { AuthProviderButtons } from "@/components/opinaflix/AuthProviderButtons";
import { AuthShell, FieldError, OrDivider } from "@/components/opinaflix/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { landingPathFor } from "@/lib/profile";
import { validateEmail } from "@/lib/validation";

type AuthSearch = { redirect?: string };

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch =>
    typeof search["redirect"] === "string" && search["redirect"].startsWith("/") && !search["redirect"].startsWith("//")
      ? { redirect: search["redirect"] }
      : {},
  head: () => ({
    meta: [
      { title: "Entrar — OpinaFlix" },
      { name: "description", content: "Entre na sua conta OpinaFlix para buscar e catalogar séries." },
      { property: "og:title", content: "Entrar — OpinaFlix" },
      { property: "og:description", content: "Acesse seu diário de séries no OpinaFlix." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed"))
    return "Seu e-mail ainda não foi confirmado. Abra o link que enviamos para sua caixa de entrada.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Muitas tentativas. Aguarde um pouco e tente novamente.";
  if (m.includes("fetch")) return "Sem conexão com o servidor. Verifique sua internet.";
  return "Não foi possível entrar agora. Tente novamente.";
}

function LoginPage() {
  const search = Route.useSearch();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  async function goAfterLogin() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    const landing = await landingPathFor(data.user.id);
    if (landing === "/busca" && search.redirect) {
      router.history.replace(search.redirect);
      return;
    }
    await router.navigate({ to: landing, replace: true });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    const emailError = validateEmail(email);
    if (emailError) next.email = emailError;
    if (!password) next.password = "Informe sua senha.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setLoading(false);
      setErrors({ form: translateAuthError(error.message) });
      return;
    }
    await goAfterLogin();
    setLoading(false);
  }

  return (
    <AuthShell
      title="Entrar"
      subtitle="Bom te ver de novo. Suas séries estão esperando."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link to="/cadastro" className="font-semibold text-primary-glow hover:underline">
            Cadastre-se
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        <div>
          <Label htmlFor="email" className="sr-only">
            E-mail
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          <FieldError id="email-error" message={errors.email} />
        </div>
        <div>
          <Label htmlFor="password" className="sr-only">
            Senha
          </Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          <FieldError id="password-error" message={errors.password} />
        </div>
        {errors.form ? (
          <p role="alert" className="rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {errors.form}
          </p>
        ) : null}
        <Button type="submit" variant="brand" size="xl" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Entrar
        </Button>
      </form>
      <OrDivider />
      <AuthProviderButtons onSignedIn={() => void goAfterLogin()} />
    </AuthShell>
  );
}
