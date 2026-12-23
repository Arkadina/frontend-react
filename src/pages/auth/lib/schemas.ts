import { z } from "zod";

const passwordFields = {
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
  confirmPassword: z.string(),
};

const withPasswordConfirmation = <T extends z.ZodRawShape>(shape: T) =>
  z.object(shape).refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não combinam.",
    path: ["confirmPassword"],
  });

export const passwordSchema = withPasswordConfirmation(passwordFields);

export const signUpSchema = withPasswordConfirmation({
  email: z.string().email("Informe um e-mail válido."),
  ...passwordFields,
});

/** Primeira mensagem de cada campo. */
export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}
