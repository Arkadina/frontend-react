import { useEffect, useState, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import AuthField from "@/pages/auth/components/AuthField";
import AuthHeading from "@/pages/auth/components/AuthHeading";
import AuthNotice from "@/pages/auth/components/AuthNotice";
import FormMessage from "@/pages/auth/components/FormMessage";
import SubmitButton from "@/pages/auth/components/SubmitButton";
import { authErrorMessage, updatePassword } from "@/pages/auth/lib/auth";
import { fieldErrors, passwordSchema } from "@/pages/auth/lib/schemas";

const REDIRECT_DELAY = 4000;

export default function UpdatePasswordPage() {
  usePageTitle("Atualizar senha");
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => navigate("/", { replace: true }), REDIRECT_DELAY);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);

    const validation = passwordSchema.safeParse({
      password: form.get("password"),
      confirmPassword: form.get("confirmPassword"),
    });
    setErrors(validation.success ? {} : fieldErrors(validation.error));
    if (!validation.success) return;

    setPending(true);
    const { error } = await updatePassword(validation.data.password);
    setPending(false);
    if (error) setError(authErrorMessage(error));
    else setSuccess(true);
  }

  if (success) {
    return (
      <AuthNotice
        icon={CircleCheck}
        title="Senha alterada"
        description="Sua senha foi atualizada. Você vai para a plataforma em alguns instantes."
      >
        <Button className="w-full" onClick={() => navigate("/", { replace: true })}>
          Ir para a plataforma
        </Button>
      </AuthNotice>
    );
  }

  return (
    <>
      <AuthHeading title="Crie uma nova senha" description="Informe sua nova senha e confirme para continuar." />
      <form onSubmit={handleSubmit} noValidate className="grid gap-5">
        {error && <FormMessage type="error">{error}</FormMessage>}
        <AuthField
          label="Nova senha"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          hint="Use pelo menos 8 caracteres."
          error={errors.password}
        />
        <AuthField
          label="Repita a nova senha"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          error={errors.confirmPassword}
        />
        <SubmitButton pending={pending}>Atualizar senha</SubmitButton>
      </form>
    </>
  );
}
