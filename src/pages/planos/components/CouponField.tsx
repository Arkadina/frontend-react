import { useState } from "react";
import { Loader2, TicketPercent, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/utils/supabase/client";
import { functionErrorMessage } from "@/utils/supabase/functionError";

export type AppliedCoupon = { code: string; subtotal: number; discount: number; total: number };

type CouponFieldProps = {
  /** Plano e período: "premium_yearly". */
  plan: string;
  coupon: AppliedCoupon | null;
  onChange: (coupon: AppliedCoupon | null) => void;
  /** Trava o campo enquanto o Pix é gerado. */
  disabled?: boolean;
};

/** Campo de cupom do checkout. Aqui é só a prévia: o desconto é conferido de novo ao gerar o Pix. */
export default function CouponField({ plan, coupon, onChange, disabled }: CouponFieldProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  async function handleApply(event: React.FormEvent) {
    event.preventDefault();
    if (!code.trim() || isChecking) return;

    setIsChecking(true);
    setError(null);
    const { data, error } = await createClient().functions.invoke<AppliedCoupon>("coupon-validate", {
      body: { plan, coupon: code.trim() },
    });

    if (error || !data) setError(await functionErrorMessage(error, "Não foi possível validar o cupom."));
    else {
      onChange(data);
      setCode("");
    }
    setIsChecking(false);
  }

  if (coupon) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl bg-success/10 py-2 pl-3.5 pr-2 text-success">
        <TicketPercent className="size-4 shrink-0" />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold" role="status">
          {coupon.code}
          <span className="sr-only"> aplicado</span>
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Remover cupom"
          title="Remover cupom"
          disabled={disabled}
          onClick={() => onChange(null)}
        >
          <X />
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleApply}>
      <label htmlFor="checkout-coupon" className="mb-1.5 block text-xs font-medium text-muted-foreground">
        Cupom de desconto
      </label>
      <div className="flex gap-2">
        <Input
          id="checkout-coupon"
          value={code}
          maxLength={32}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="Digite o código"
          className="uppercase placeholder:normal-case"
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={error ? "checkout-coupon-error" : undefined}
          onChange={(event) => {
            setCode(event.target.value);
            setError(null);
          }}
        />
        <Button type="submit" variant="outline" className="h-10 px-4" disabled={disabled || isChecking || !code.trim()}>
          {isChecking ? <Loader2 className="animate-spin" aria-label="Validando" /> : "Aplicar"}
        </Button>
      </div>
      {error && (
        <p id="checkout-coupon-error" role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
