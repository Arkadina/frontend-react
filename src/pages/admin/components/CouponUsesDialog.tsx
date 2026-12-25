import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/pages/admin/components/form";
import {
  couponKeys,
  fetchCouponUses,
  formatDiscount,
  formatMoney,
  PLAN_LABELS,
  type Coupon,
} from "@/pages/admin/lib/coupons";
import { plural } from "@/utils/format";

const USE_STATUS: Record<string, { label: string; tone: "good" | "muted" | "warning" | "info" }> = {
  paid: { label: "Pago", tone: "good" },
  pending: { label: "Aguardando Pix", tone: "warning" },
  refunded: { label: "Reembolsado", tone: "info" },
  canceled: { label: "Não pago", tone: "muted" },
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** Quem usou (ou tentou usar) o cupom. */
export function CouponUsesDialog({ coupon, onClose }: { coupon: Coupon; onClose: () => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: couponKeys.uses(coupon.id),
    queryFn: () => fetchCouponUses(coupon.id),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Quem usou {coupon.code}</DialogTitle>
          <DialogDescription>
            {formatDiscount(coupon)} de desconto · {plural(coupon.used, "uso", "usos")}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60dvh] overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <p role="alert" className="text-sm text-destructive">
              Não foi possível carregar os usos: {error.message}
            </p>
          ) : !data?.length ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
              <Users className="size-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">Ninguém usou este cupom ainda</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {data.map((use) => {
                const name = use.username || (use.user_id ? "Sem nome" : "Conta apagada");
                const status = USE_STATUS[use.status] ?? USE_STATUS.canceled;
                return (
                  <li key={use.id} className="flex items-center gap-3 py-3">
                    <Avatar className="size-9">
                      <AvatarImage src={use.avatar_url ?? undefined} alt="" />
                      <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary-soft-foreground">
                        {name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{name}</p>
                      {use.email && <p className="truncate text-xs text-muted-foreground">{use.email}</p>}
                      <p className="text-xs text-muted-foreground">
                        {PLAN_LABELS[use.plan] ?? use.plan} · {formatDateTime(use.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-sm font-semibold tabular-nums">{formatMoney(use.final_amount)}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        -{formatMoney(use.discount_amount)}
                      </span>
                      <StatusPill tone={status.tone}>{status.label}</StatusPill>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
