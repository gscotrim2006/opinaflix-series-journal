import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Check, Loader2, MailCheck, X } from "lucide-react";

import { AuthProviderButtons } from "@/components/opinaflix/AuthProviderButtons";
import { AuthShell, FieldError, OrDivider } from "@/components/opinaflix/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { landingPathFor } from "@/lib/profile";
import { PASSWORD_MIN_LENGTH, validateEmail, validatePassword } from "@/lib/validation";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [
      { title: "Criar conta — OpinaFlix" },
      {
        name: "description",
        content: "Crie sua conta gratuita no OpinaFlix e comece o diário das suas séries.",
      },
      { property: "og:title", content: "Criar conta — OpinaFlix" },
      { property: "og:description", content: "Cadastre-se com e-mail e senha em menos de um minuto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignUpPage,
});

type Errors = { email?: string; password?: string; confirm?: string; form?: string };

function Rule({ ok, children }: { ok: boolean; children: string }) {
  return (
    <li className={cn("flex items-center gap-1.5", ok ? "text-success" : "text-muted-foreground")}>
      {ok ? <Check className="size-3.5" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />}
      {children}
    </li>
  );
}

function SignUpPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function goAfterLogin() {
    const { data } = await supabase.auth.getUser();
    if (data.user) navigate({ to: await landingPathFor(data.user.id), replace: true });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    const emailError = validateEmail(email);
    if (emailError) next.email = emailError;
    const passwordError = validatePassword(password);
    if (passwordError) next.password = passwordError;
    if (!passwordError && confirm !== password) next.confirm = "As senhas não são iguais.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    const cleanEmail = email.trim();
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    setLoading(false);

    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("already registered") || m.includes("already exists")) {
        setErrors({ email: "Este e-mail já está cadastrado. Tente entrar." });
      } else if (m.includes("password")) {
        setErrors({ password: "Essa senha não é aceita. Escolha uma senha mais forte." });
      } else if (m.includes("rate limit")) {
        setErrors({ form: "Muitas tentativas. Aguarde alguns minutos e tente de novo." });
      } else {
        setErrors({ form: "Não foi possível criar sua conta agora. Tente novamente." });
      }
      return;
    }
    // Com confirmação de e-mail ativa, um e-mail já cadastrado volta sem identidades.
    if (data.user && data.user.identities?.length === 0) {
      setErrors({ email: "Este e-mail já está cadastrado. Tente entrar." });
      return;
    }
    if (data.session) {
      await goAfterLogin();
      return;
    }
    setSentTo(cleanEmail);
  }

  if (sentTo) {
    return (
      <AuthShell title="Confirme seu e-mail" footer={<Link to="/auth" className="font-semibold text-primary-glow hover:underline">Ir para o login</Link>}>
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <p className="text-sm text-muted-foreground">
            Enviamos um link de confirmação para{" "}
            <span className="font-semibold text-foreground">{sentTo}</span>. Abra o e-mail e clique
            no link para ativar sua conta. Depois é só entrar.
          </p>
          <p className="text-xs text-muted-foreground">Não chegou? Confira a caixa de spam.</p>
        </div>
      </AuthShell>
    );
  }

  const hasLength = password.length >= PASSWORD_MIN_LENGTH;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Comece seu diário de séries em menos de um minuto."
      footer={
        <>
          Já tem conta?{" "}
          <Link to="/auth" className="font-semibold text-primary-glow hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        <div>
          <Label htmlFor="email" className="sr-only">E-mail</Label>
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
          <Label htmlFor="password" className="sr-only">Senha</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby="password-rules"
          />
          <ul id="password-rules" className="mt-2 grid gap-1 text-xs">
            <Rule ok={hasLength}>{`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres`}</Rule>
            <Rule ok={hasLetterAndNumber}>Letras e números</Rule>
          </ul>
          <FieldError id="password-error" message={errors.password} />
        </div>
        <div>
          <Label htmlFor="confirm" className="sr-only">Confirmar senha</Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            placeholder="Confirmar senha"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={Boolean(errors.confirm)}
            aria-describedby={errors.confirm ? "confirm-error" : undefined}
          />
          <FieldError id="confirm-error" message={errors.confirm} />
        </div>
        {errors.form ? (
          <p role="alert" className="rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {errors.form}
          </p>
        ) : null}
        <Button type="submit" variant="brand" size="xl" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Criar conta
        </Button>
      </form>
      <OrDivider />
      <AuthProviderButtons onSignedIn={() => void goAfterLogin()} />
    </AuthShell>
  );
}
