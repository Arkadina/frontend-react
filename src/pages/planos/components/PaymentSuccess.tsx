import { CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";

const PLAN_LABELS = { premium: "Premium", complete: "Complete" };

const formatCurrency = (value: number) => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

interface Props {
  amount: number;
  plan: "premium" | "complete";
  method: string;
  paidAt: string;
  expiresAt: string;
  /** Fecha o checkout (o dialog fica aberto por cima da página). */
  onClose?: () => void;
}

export function PaymentSuccess({ amount, plan, method, paidAt, expiresAt, onClose }: Props) {
  const navigate = useNavigate();

  return (
    <div className="p-6 sm:p-8">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" strokeWidth={1.75} />
        <h2 className="mt-3 text-xl font-semibold tracking-tight">Pagamento confirmado</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Seu plano {PLAN_LABELS[plan]} está ativo, com todos os recursos liberados.
        </p>
      </div>

      <dl className="mt-6 divide-y divide-border rounded-lg border border-border px-4 text-sm">
        <InfoRow label="Valor" value={formatCurrency(amount)} />
        <InfoRow label="Plano" value={PLAN_LABELS[plan]} />
        <InfoRow label="Método" value={method} />
        <InfoRow label="Data" value={formatDate(paidAt)} />
        <InfoRow label="Validade" value={formatDate(expiresAt)} />
      </dl>

      <Button className="mt-6 h-10 w-full" onClick={() => (onClose ? onClose() : navigate("/"))}>
        {onClose ? "Começar a usar" : "Voltar para o início"}
      </Button>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
