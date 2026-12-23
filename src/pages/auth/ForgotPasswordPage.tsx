import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { buttonVariants } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import AuthField from "@/pages/auth/components/AuthField";
import AuthHeading from "@/pages/auth/components/AuthHeading";
import AuthNotice from "@/pages/auth/components/AuthNotice";
import FormMessage from "@/pages/auth/components/FormMessage";
import SubmitButton from "@/pages/auth/components/SubmitButton";
import { authErrorMessage, sendPasswordReset } from "@/pages/auth/lib/auth";

export default function ForgotPasswordPage() {
  usePageTitle("Recuperar senha");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    setError(null);

    const { error } = await sendPasswordReset(email);
    setPending(false);
    if (error) setError(authErrorMessage(error));
    else setSent(true);
  }

  if (sent) {
    return (
      <AuthNotice
        icon={MailCheck}
        title="Verifique seu e-mail"
        description="Enviamos um link para redefinir sua senha. Abra neste mesmo navegador e confira também a pasta de spam."
      >
        <Link to="/login" className={buttonVariants({ className: "w-full" })}>
          Voltar para o login
        </Link>
        <p className="mt-4 text-xs text-muted-foreground">
          Não recebeu o e-mail? Aguarde alguns minutos e tente novamente.
        </p>
      </AuthNotice>
    );
  }

  return (
    <>
      <AuthHeading
        title="Recupere sua senha"
        description="Informe seu e-mail e enviaremos um link para você criar uma nova."
      />
      <form onSubmit={handleSubmit} className="grid gap-5">
        {error && <FormMessage type="error">{error}</FormMessage>}
        <AuthField
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          required
        />
        <SubmitButton pending={pending}>Enviar link</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Lembrou a senha?{" "}
        <Link to="/login" className="font-medium text-primary-soft-foreground hover:underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
