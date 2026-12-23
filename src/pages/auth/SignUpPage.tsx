import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";

import { buttonVariants } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import AuthField from "@/pages/auth/components/AuthField";
import AuthHeading from "@/pages/auth/components/AuthHeading";
import AuthNotice from "@/pages/auth/components/AuthNotice";
import FormMessage from "@/pages/auth/components/FormMessage";
import GoogleButton from "@/pages/auth/components/GoogleButton";
import SubmitButton from "@/pages/auth/components/SubmitButton";
import TermsAgree from "@/pages/auth/components/TermsAgree";
import { authErrorMessage, signUp } from "@/pages/auth/lib/auth";
import { fieldErrors, signUpSchema } from "@/pages/auth/lib/schemas";

export default function SignUpPage() {
  usePageTitle("Criar conta grátis");
  const { search } = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);

    const validation = signUpSchema.safeParse({
      email: String(form.get("email")).trim(),
      password: form.get("password"),
      confirmPassword: form.get("confirmPassword"),
    });
    setErrors(validation.success ? {} : fieldErrors(validation.error));
    if (!validation.success) return;

    setPending(true);
    const { data, error } = await signUp(validation.data.email, validation.data.password);
    setPending(false);

    if (error) return setError(authErrorMessage(error));

    // Com a confirmação por e-mail desligada no Supabase, a sessão já vem pronta e o guard leva para o início
    // (o perfil é criado pelo SessionSync). Com ela ligada, falta clicar no link do e-mail.
    if (data.session) toast.success("Sua conta foi criada!");
    else setEmailSent(true);
  }

  if (emailSent) {
    return (
      <AuthNotice
        icon={MailCheck}
        title="Verifique seu e-mail"
        description="Sua conta foi criada. Clique no link que enviamos para confirmar e começar a estudar."
      >
        <Link to={{ pathname: "/login", search }} className={buttonVariants({ className: "w-full" })}>
          Ir para o login
        </Link>
      </AuthNotice>
    );
  }

  return (
    <>
      <AuthHeading title="Crie sua conta" description="É grátis e leva menos de um minuto." />

      <div className="grid gap-6">
        {error && <FormMessage type="error">{error}</FormMessage>}

        <form onSubmit={handleSubmit} noValidate className="grid gap-5">
          <AuthField
            label="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            required
            error={errors.email}
          />
          <AuthField
            label="Senha"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            hint="Use pelo menos 8 caracteres."
            error={errors.password}
          />
          <AuthField
            label="Confirmar senha"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            error={errors.confirmPassword}
          />
          <SubmitButton pending={pending}>Criar conta</SubmitButton>
        </form>

        <GoogleButton />
      </div>
      <TermsAgree />
    </>
  );
}
