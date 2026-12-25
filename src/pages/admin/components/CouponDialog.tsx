import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Field } from "@/pages/admin/components/form";
import { MAX_PERCENT, PLAN_LABELS, saveCoupon, type Coupon, type CouponInput } from "@/pages/admin/lib/coupons";

type CouponDialogProps = {
  /** Sem cupom: cria um novo. */
  coupon: Coupon | null;
  onClose: () => void;
  onSaved: () => void;
};

/** "2027-01-31T..." → "2027-01-31", no fuso de quem está usando. */
function toDateInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const toIso = (date: string, time: string) => (date ? new Date(`${date}T${time}`).toISOString() : null);

/** Aceita "7,5" e "7.5". */
const parseDecimal = (value: string) => Number(value.replace(",", "."));

export function CouponDialog({ coupon, onClose, onSaved }: CouponDialogProps) {
  const [code, setCode] = useState(coupon?.code ?? "");
  const [value, setValue] = useState(coupon ? String(coupon.discount_value).replace(".", ",") : "");
  const [plans, setPlans] = useState<string[]>(coupon?.plans ?? []);
  const [maxTotal, setMaxTotal] = useState(coupon?.max_redemptions?.toString() ?? "");
  const [maxPerUser, setMaxPerUser] = useState(String(coupon?.max_per_user ?? 1));
  const [startsAt, setStartsAt] = useState(toDateInput(coupon?.starts_at ?? null));
  const [expiresAt, setExpiresAt] = useState(toDateInput(coupon?.expires_at ?? null));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function validate(): string | null {
    const discount = parseDecimal(value);
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return "O código precisa ter de 3 a 32 letras, números, - ou _.";
    if (!(discount >= 0.01)) return "Informe o valor do desconto.";
    if (discount > MAX_PERCENT) return `O desconto pode ser de no máximo ${MAX_PERCENT}%.`;
    if (maxTotal && !(Number.isInteger(Number(maxTotal)) && Number(maxTotal) > 0)) return "Limite total inválido.";
    if (!(Number.isInteger(Number(maxPerUser)) && Number(maxPerUser) > 0)) return "Limite por pessoa inválido.";
    if (startsAt && expiresAt && expiresAt < startsAt) return "O cupom termina antes de começar.";
    return null;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const invalid = validate();
    setError(invalid);
    if (invalid || isSaving) return;

    const input: CouponInput = {
      code,
      discount_value: parseDecimal(value),
      plans: plans.length ? plans : null,
      max_redemptions: maxTotal ? Number(maxTotal) : null,
      max_per_user: Number(maxPerUser),
      starts_at: toIso(startsAt, "00:00:00"),
      expires_at: toIso(expiresAt, "23:59:59"),
      is_active: coupon?.is_active ?? true,
    };

    setIsSaving(true);
    try {
      await saveCoupon(input, coupon?.id);
      toast.success(coupon ? "Cupom atualizado." : `Cupom ${code} criado.`);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar o cupom.");
    } finally {
      setIsSaving(false);
    }
  }

  const togglePlan = (plan: string) =>
    setPlans((current) => (current.includes(plan) ? current.filter((item) => item !== plan) : [...current, plan]));

  return (
    <Dialog open onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <DialogHeader>
            <DialogTitle>{coupon ? "Editar cupom" : "Novo cupom"}</DialogTitle>
            <DialogDescription>
              {coupon ? "Quem já usou mantém o desconto que recebeu." : "Sem data de início, ele vale assim que for criado."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Código" htmlFor="coupon-code">
              <Input
                id="coupon-code"
                value={code}
                maxLength={32}
                autoComplete="off"
                spellCheck={false}
                placeholder="BEMVINDO10"
                onChange={(event) => setCode(event.target.value.toUpperCase().replace(/\s/g, ""))}
              />
            </Field>
            <Field label={`Desconto (%, máx. ${MAX_PERCENT})`} htmlFor="coupon-value">
              <Input
                id="coupon-value"
                value={value}
                inputMode="decimal"
                autoComplete="off"
                placeholder="10"
                onChange={(event) => setValue(event.target.value.replace(/[^\d.,]/g, ""))}
              />
            </Field>
          </div>

          <Field label="Planos" hint={plans.length ? undefined : "Nenhum marcado: vale para todos os planos."}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(PLAN_LABELS).map(([plan, label]) => (
                <button
                  key={plan}
                  type="button"
                  aria-pressed={plans.includes(plan)}
                  onClick={() => togglePlan(plan)}
                  className={cn(
                    "rounded-md border px-2 py-2 text-xs font-medium transition-colors",
                    plans.includes(plan)
                      ? "border-primary bg-primary-soft text-primary-soft-foreground"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Limite total de usos" htmlFor="coupon-max">
              <Input
                id="coupon-max"
                value={maxTotal}
                inputMode="numeric"
                placeholder="Sem limite"
                onChange={(event) => setMaxTotal(event.target.value.replace(/\D/g, "").slice(0, 9))}
              />
            </Field>
            <Field label="Usos por pessoa" htmlFor="coupon-per-user">
              <Input
                id="coupon-per-user"
                value={maxPerUser}
                inputMode="numeric"
                onChange={(event) => setMaxPerUser(event.target.value.replace(/\D/g, "").slice(0, 9))}
              />
            </Field>
            <Field label="Começa em (opcional)" htmlFor="coupon-start">
              <Input
                id="coupon-start"
                type="date"
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
              />
            </Field>
            <Field label="Vale até (opcional)" htmlFor="coupon-end">
              <Input
                id="coupon-end"
                type="date"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
              />
            </Field>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="animate-spin" />}
              {coupon ? "Salvar" : "Criar cupom"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
