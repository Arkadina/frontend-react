import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";

import { usePageTitle } from "@/hooks/usePageTitle";
import AuthField from "@/pages/auth/components/AuthField";
import AuthHeading from "@/pages/auth/components/AuthHeading";
import FormMessage from "@/pages/auth/components/FormMessage";
import GoogleButton from "@/pages/auth/components/GoogleButton";
import SubmitButton from "@/pages/auth/components/SubmitButton";
import TermsAgree from "@/pages/auth/components/TermsAgree";
import { authErrorMessage, signIn } from "@/pages/auth/lib/auth";

export default function LoginPage() {
  usePageTitle("Entrar");
  const { search, state } = useLocation();
  const [error, setError] = useState<string | null>((state as { authError?: string } | null)?.authError ?? null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const { error } = await signIn(String(form.get("email")).trim(), String(form.get("password")));
    // Com a sessão criada, o guard GuestOnly leva para `?from=` ou para o início.
    if (error) setError(authErrorMessage(error));
    setPending(false);
  }

  return (
    <>
      <AuthHeading title="Acesse sua conta" description="Entre para continuar seus estudos de onde parou." />

      <div className="grid gap-6">
        {error && <FormMessage type="error">{error}</FormMessage>}

        <form onSubmit={handleSubmit} className="grid gap-5">
          <AuthField
            label="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            required
          />
          <AuthField
            label="Senha"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aside={
              <Link
                to="/esqueci-minha-senha"
                className="text-xs font-medium text-primary-soft-foreground hover:underline"
              >
                Esqueci minha senha
              </Link>
            }
          />
          <SubmitButton pending={pending}>Entrar</SubmitButton>
        </form>

        <GoogleButton />

        <p className="text-center text-sm text-muted-foreground">
          Novo por aqui?{" "}
          <Link
            to={{ pathname: "/signup", search }}
            className="font-medium text-primary-soft-foreground hover:underline"
          >
            Criar conta
          </Link>
        </p>
      </div>
      <TermsAgree />
    </>
  );
}
