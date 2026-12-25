import type { Database } from "@/types/database.types";
import { createClient } from "@/utils/supabase/client";

type CouponRow = Database["public"]["Tables"]["coupons"]["Row"];
export type CouponInput = Omit<CouponRow, "id" | "created_at" | "discount_type">;
export type CouponUse = Database["public"]["Functions"]["admin_coupon_redemptions"]["Returns"][number];

export type Coupon = CouponRow & {
  /** Pix pagos com o cupom. */
  used: number;
  /** Pix gerados e ainda não pagos. */
  pending: number;
  discountTotal: number;
  revenueTotal: number;
};

/** Maior desconto, em %. O banco também recusa acima disso (coupons_percent_max em coupons.sql). */
export const MAX_PERCENT = 10;

export const couponKeys = {
  all: ["admin", "coupons"] as const,
  uses: (id: string) => ["admin", "coupons", id, "uses"] as const,
};

export const PLAN_LABELS: Record<string, string> = {
  premium_monthly: "Premium mensal",
  premium_semiannual: "Premium semestral",
  premium_yearly: "Premium anual",
  complete_monthly: "Complete mensal",
  complete_semiannual: "Complete semestral",
  complete_yearly: "Complete anual",
};

export const formatMoney = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const formatDiscount = (coupon: Pick<CouponRow, "discount_value">) =>
  `${coupon.discount_value.toLocaleString("pt-BR")}%`;

export type CouponStatus = "active" | "scheduled" | "expired" | "soldOut" | "inactive";

export function couponStatus(coupon: Coupon, now = new Date()): CouponStatus {
  if (!coupon.is_active) return "inactive";
  if (coupon.expires_at && new Date(coupon.expires_at) <= now) return "expired";
  if (coupon.max_redemptions !== null && coupon.used >= coupon.max_redemptions) return "soldOut";
  if (coupon.starts_at && new Date(coupon.starts_at) > now) return "scheduled";
  return "active";
}

export async function fetchCoupons(): Promise<Coupon[]> {
  const supabase = createClient();
  const [coupons, stats] = await Promise.all([
    supabase.from("coupons").select("*").order("created_at", { ascending: false }),
    supabase.rpc("admin_coupon_stats"),
  ]);
  if (coupons.error) throw new Error(coupons.error.message);
  if (stats.error) throw new Error(stats.error.message);

  const statsById = new Map(stats.data.map((item) => [item.coupon_id, item]));
  return coupons.data.map((coupon) => {
    const item = statsById.get(coupon.id);
    return {
      ...coupon,
      used: item?.used ?? 0,
      pending: item?.pending ?? 0,
      discountTotal: item?.discount_total ?? 0,
      revenueTotal: item?.revenue_total ?? 0,
    };
  });
}

export async function fetchCouponUses(couponId: string): Promise<CouponUse[]> {
  const { data, error } = await createClient().rpc("admin_coupon_redemptions", { p_coupon_id: couponId });
  if (error) throw new Error(error.message);
  return data;
}

/** Cria o cupom ou, com `id`, altera os campos enviados. */
export async function saveCoupon(input: CouponInput, id?: string) {
  const table = createClient().from("coupons");
  const { data, error } = await (id ? table.update(input).eq("id", id) : table.insert(input)).select("id");

  if (error?.code === "23505") throw new Error("Já existe um cupom com este código.");
  if (error) throw new Error(error.message);
  if (!data.length) throw new Error("O cupom não foi salvo: sem permissão ou ele não existe mais.");
}

export async function setCouponActive(id: string, isActive: boolean) {
  const { data, error } = await createClient().from("coupons").update({ is_active: isActive }).eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data.length) throw new Error("O cupom não foi alterado: sem permissão ou ele não existe mais.");
}
