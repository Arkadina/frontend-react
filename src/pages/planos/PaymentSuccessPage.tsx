import { CheckCircle2 } from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";

/** Volta do pagamento: /success?session_id=…&user_id=… */
export default function PaymentSuccessPage() {
  usePageTitle("Pagamento confirmado");
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");

  if (!sessionId || !searchParams.get("user_id")) return <Navigate to="/" replace />;

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto size-10 text-success" strokeWidth={1.75} />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Pagamento confirmado</h1>
        <p className="mt-2 text-sm text-muted-foreground">Seu plano já está ativo. Bons estudos!</p>
        <p className="mt-5 rounded-lg bg-muted px-3 py-2 text-left text-xs text-muted-foreground">
          Pedido <span className="break-all font-mono text-foreground">{sessionId}</span>
        </p>
        <Button nativeButton={false} className="mt-6 h-10 w-full" render={<Link to="/" replace />}>
          Voltar para a plataforma
        </Button>
      </div>
    </main>
  );
}
