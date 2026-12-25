import { useEffect, useState } from "react";
import { Copy, Building2, Info, Clock, Check } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { useUserStore } from "@/providers/UserStoreProvider";
interface PixPaymentProps {
  pix: {
    payment_id: string;
    qr_code: string;
    qr_code_base64: string;
    expires_at: string;
    amount: number;
    receiver_name: string;
    receiver_document?: string;
  };
  setStep: (step: "checkout" | "pix" | "success") => void;
  setPaymentData: (data: any) => void;
}

export function PixPayment({ pix, setStep, setPaymentData }: PixPaymentProps) {
  const [remaining, setRemaining] = useState("");
  const supabase = createClient();
  const setUserPlanType = useUserStore((state) => state.setUserPlanType);

  useEffect(() => {
    const updateRemaining = () => {
      const expiresAt = new Date(pix.expires_at).getTime();
      const diff = expiresAt - Date.now();

      if (diff <= 0) {
        setRemaining("Expirado");
        return;
      }

      const totalSeconds = Math.floor(diff / 1000);

      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setRemaining(hours > 0 ? `${hours}h ${minutes}m` : `${minutes}:${String(seconds).padStart(2, "0")}`);
    };

    updateRemaining();

    const timer = setInterval(updateRemaining, 1000);

    return () => clearInterval(timer);
  }, [pix.expires_at]);

  useEffect(() => {
    const channel = supabase
      .channel(`payment-${pix.payment_id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "payments",
          filter: `mercado_pago_payment_id=eq.${pix.payment_id}`,
        },
        (payload) => {
          if (payload.new.status === "approved") {
            setPaymentData({
              amount: payload.new.amount,
              method: payload.new.payment_method,
              paidAt: payload.new.paid_at,
              plan: payload.new.plan.split("_")[0] as "premium" | "complete",
              expiresAt: payload.new.current_period_end,
            });

            setUserPlanType(payload.new.plan.split("_")[0] as "premium" | "complete");

            setStep("success");
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pix.payment_id, setStep]);

  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pix.qr_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className="mx-auto max-w-5xl rounded-xl  p-6 sm:p-8">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-stretch lg:divide-x lg:divide-border/60">
        {/* Left Column: QR Code & Status */}
        <div className="flex flex-col items-center gap-6 lg:w-80 lg:pr-8">
          <div className="w-full">
            {/* QR CODE */}
            <div className="relative mx-auto w-full max-w-[250px]">
              <div className="rounded-[28px] bg-card p-3 ring-1 ring-border/60">
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-[20px] bg-card p-4">
                  <img
                    src={`data:image/png;base64,${pix.qr_code_base64}`}
                    alt="QR Code PIX"
                    className="h-full w-full object-contain"
                  />{" "}
                </div>{" "}
              </div>

              {/* TIMER */}
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2">
                <div className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-background px-3.5 py-1.5 text-xs font-semibold text-warning-strong ring-1 ring-border/60">
                  <Clock className="h-3.5 w-3.5" />
                  Expira em {remaining}
                </div>
              </div>
            </div>
          </div>

          {/* STATUS */}
          <div className="mt-2 flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            <span className="text-xs font-medium text-muted-foreground">Aguardando pagamento</span>
          </div>

          {/* INFO */}
          <div className="w-full rounded-xl bg-muted/40 px-4 py-3 text-center ring-1 ring-border/40">
            <p className="text-xs leading-4 text-muted-foreground">
              A confirmação acontece automaticamente após o pagamento.
            </p>
          </div>
        </div>

        {/* Right Column: Billing Details & Copy Code */}
        <div className="flex flex-1 flex-col justify-between gap-6 lg:pl-8">
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span>Dados da cobrança</span>
            </div>

            {/* Payment Details Card */}
            <div className="rounded-xl border border-border/50 bg-muted/30 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Recebedor</span>
                <span className="font-medium text-foreground">{pix.receiver_name}</span>
              </div>

              {pix.receiver_document && (
                <div className="flex items-center justify-between text-sm pt-2.5 border-t border-border/40">
                  <span className="text-muted-foreground">CPF/CNPJ</span>
                  <span className="font-medium text-foreground">{pix.receiver_document}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-sm pt-2.5 border-t border-border/40">
                <span className="text-muted-foreground">Valor</span>
                <span className="text-xl font-semibold text-success">
                  {pix.amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </span>
              </div>
            </div>

            {/* PIX Copy & Paste Input */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">Código PIX (Copia e Cola)</label>
              <div className="relative">
                <input
                  type="text"
                  readOnly
                  value={pix.qr_code}
                  className="w-full rounded-xl border border-input bg-background py-3 pl-3 pr-28 text-xs font-mono text-muted-foreground select-all focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  onClick={handleCopy}
                  type="button"
                  className="absolute right-1.5 top-1.5 bottom-1.5 flex items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-95"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Info Banner */}
          <div className="flex gap-3 rounded-xl border border-primary/20 bg-primary-soft/50 p-3.5 text-xs text-primary-soft-foreground">
            <Info className="h-4 w-4 shrink-0 text-primary mt-0.5" />
            <p className="leading-relaxed">
              Assim que o pagamento for identificado, sua assinatura será ativada automaticamente. Não é necessário
              enviar comprovante.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
