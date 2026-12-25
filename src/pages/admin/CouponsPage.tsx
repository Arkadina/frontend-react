import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, TicketPercent, Users } from "lucide-react";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { usePageTitle } from "@/hooks/usePageTitle";
import { AdminOnly } from "@/pages/admin/components/AdminOnly";
import { CouponDialog } from "@/pages/admin/components/CouponDialog";
import { CouponUsesDialog } from "@/pages/admin/components/CouponUsesDialog";
import { StatusPill } from "@/pages/admin/components/form";
import {
  couponKeys,
  couponStatus,
  fetchCoupons,
  formatDiscount,
  formatMoney,
  PLAN_LABELS,
  setCouponActive,
  type Coupon,
  type CouponStatus,
} from "@/pages/admin/lib/coupons";
import { formatNumber } from "@/utils/format";

const STATUS: Record<CouponStatus, { label: string; tone: "good" | "muted" | "warning" | "info" }> = {
  active: { label: "Ativo", tone: "good" },
  scheduled: { label: "Agendado", tone: "info" },
  expired: { label: "Expirado", tone: "warning" },
  soldOut: { label: "Esgotado", tone: "warning" },
  inactive: { label: "Desativado", tone: "muted" },
};

const formatDate = (value: string) => new Date(value).toLocaleDateString("pt-BR");

function formatPeriod({ starts_at, expires_at }: Coupon) {
  if (starts_at && expires_at) return `${formatDate(starts_at)} a ${formatDate(expires_at)}`;
  if (expires_at) return `Até ${formatDate(expires_at)}`;
  if (starts_at) return `Desde ${formatDate(starts_at)}`;
  return "Sem prazo";
}

const formatPlans = (plans: string[] | null) =>
  plans ? plans.map((plan) => PLAN_LABELS[plan] ?? plan).join(", ") : "Todos os planos";

export default function CouponsPage() {
  usePageTitle("Cupons");
  return (
    <AdminOnly>
      <Coupons />
    </AdminOnly>
  );
}

function Coupons() {
  const queryClient = useQueryClient();
  const { data: coupons = [], isLoading, error } = useQuery({ queryKey: couponKeys.all, queryFn: fetchCoupons });

  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  const [viewing, setViewing] = useState<Coupon | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: couponKeys.all });

  async function handleToggle(coupon: Coupon, isActive: boolean) {
    setTogglingId(coupon.id);
    try {
      await setCouponActive(coupon.id, isActive);
      await refresh();
      toast.success(isActive ? `${coupon.code} ativado.` : `${coupon.code} desativado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível alterar o cupom.");
    } finally {
      setTogglingId(null);
    }
  }

  const sum = (pick: (coupon: Coupon) => number) => coupons.reduce((total, coupon) => total + pick(coupon), 0);
  const totals = [
    { label: "Cupons ativos", value: formatNumber(coupons.filter((item) => couponStatus(item) === "active").length) },
    { label: "Usos", value: formatNumber(sum((item) => item.used)) },
    { label: "Vendido com cupom", value: formatMoney(sum((item) => item.revenueTotal)) },
    { label: "Desconto concedido", value: formatMoney(sum((item) => item.discountTotal)) },
  ];

  return (
    <div className="w-full pb-12">
      <PageHeader
        breadcrumb={[{ label: "Administração", href: "/admin" }, { label: "Cupons" }]}
        title="Cupons"
        description="Crie cupons de desconto para o checkout e acompanhe quem usou."
        actions={
          <Button className="h-10 px-4" onClick={() => setEditing("new")}>
            <Plus className="size-4" />
            Novo cupom
          </Button>
        }
      />

      <div className="page-container flex flex-col gap-5">
        {error ? (
          <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Não foi possível carregar os cupons: {error.message}
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
              {totals.map(({ label, value }) => (
                <div key={label} className="bg-card px-4 py-3.5">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-1 text-xl font-semibold tabular-nums tracking-tight">{isLoading ? "–" : value}</dd>
                </div>
              ))}
            </dl>

            {isLoading ? (
              <div className="space-y-2">
                {[0, 1, 2].map((item) => (
                  <Skeleton key={item} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            ) : !coupons.length ? (
              <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
                <TicketPercent className="size-7 text-muted-foreground" />
                <h2 className="mt-3 text-base font-semibold">Nenhum cupom ainda</h2>
                <p className="mt-1 text-sm text-muted-foreground">Crie o primeiro para liberar o desconto no checkout.</p>
                <Button className="mt-5" onClick={() => setEditing("new")}>
                  <Plus className="size-4" />
                  Novo cupom
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {coupons.map((coupon) => {
                  const status = STATUS[couponStatus(coupon)];
                  return (
                    <li key={coupon.id} className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:gap-6">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="break-all font-semibold">{coupon.code}</span>
                          <StatusPill tone={status.tone}>{status.label}</StatusPill>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatPlans(coupon.plans)} · {formatPeriod(coupon)}
                        </p>
                      </div>

                      <dl className="grid grid-cols-3 gap-4 lg:w-96">
                        <Stat label="Desconto" value={formatDiscount(coupon)} />
                        <Stat
                          label="Usos"
                          value={`${formatNumber(coupon.used)}${coupon.max_redemptions ? ` de ${formatNumber(coupon.max_redemptions)}` : ""}`}
                          hint={coupon.pending ? `+${formatNumber(coupon.pending)} aguardando Pix` : undefined}
                        />
                        <Stat label="Vendido" value={formatMoney(coupon.revenueTotal)} />
                      </dl>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => setViewing(coupon)}>
                          <Users />
                          Quem usou
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Editar ${coupon.code}`}
                          title="Editar"
                          onClick={() => setEditing(coupon)}
                        >
                          <Pencil />
                        </Button>
                        <Switch
                          className="ml-auto lg:ml-1"
                          checked={coupon.is_active}
                          disabled={togglingId === coupon.id}
                          aria-label={`${coupon.code} ativo`}
                          onCheckedChange={(checked) => handleToggle(coupon, checked)}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>

      {editing && (
        <CouponDialog
          coupon={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={refresh}
        />
      )}
      {viewing && <CouponUsesDialog coupon={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="text-xs text-warning-strong">{hint}</dd>}
    </div>
  );
}
