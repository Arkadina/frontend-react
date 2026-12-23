import { LEGAL_URL } from "@/constants/origin";

const linkClass = "underline underline-offset-2 transition-colors hover:text-foreground";

export default function TermsAgree() {
  return (
    <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
      Ao continuar, você concorda com nossos{" "}
      <a href={LEGAL_URL} className={linkClass}>
        Termos de Serviço
      </a>{" "}
      e{" "}
      <a href={LEGAL_URL} className={linkClass}>
        Política de Privacidade
      </a>
      .
    </p>
  );
}
