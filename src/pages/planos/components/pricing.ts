export type BillingType = "monthly" | "semiannual" | "yearly";
export type PaidPlan = "premium" | "complete";
export type PlanKey = "free" | PaidPlan;

export const BILLING_OPTIONS: { value: BillingType; label: string; discount?: number }[] = [
  { value: "monthly", label: "Mensal" },
  { value: "semiannual", label: "Semestral", discount: 10 },
  { value: "yearly", label: "Anual", discount: 20 },
];

export const plans = {
  monthly: {
    premium: { price: "R$ 29,99", period: "/mês", priceId: "premium_monthly", months: 1 },
    complete: { price: "R$ 48,99", period: "/mês", priceId: "complete_monthly", months: 1 },
  },
  semiannual: {
    premium: {
      price: "R$ 26,99",
      full_price: "R$ 149,99",
      period: "/mês",
      priceId: "premium_semiannual",
      months: 6,
      discountPorcentage: 10,
    },
    complete: {
      price: "R$ 43,99",
      full_price: "R$ 269,99",
      period: "/mês",
      priceId: "complete_semiannual",
      months: 6,
      discountPorcentage: 10,
    },
  },
  yearly: {
    premium: {
      price: "R$ 23,99",
      full_price: "R$ 239,99",
      period: "/mês",
      priceId: "premium_yearly",
      months: 12,
      discountPorcentage: 20,
    },
    complete: {
      price: "R$ 38,99",
      full_price: "R$ 419,99",
      period: "/mês",
      priceId: "complete_yearly",
      months: 12,
      discountPorcentage: 20,
    },
  },
};

/** Recursos por plano. Os números seguem os limites de ai_plan_limits. */
export const FEATURE_ROWS: {
  label: string;
  free: string | boolean;
  premium: string | boolean;
  complete: string | boolean;
}[] = [
  { label: "Questões", free: "20 por dia", premium: "Ilimitadas", complete: "Ilimitadas" },
  { label: "Listas", free: "Até 5", premium: "Até 20", complete: "Ilimitadas" },
  { label: "Simulados", free: "2 por mês", premium: "7 por mês", complete: "Ilimitados" },
  { label: "Gerar listas automáticas", free: false, premium: true, complete: true },
  { label: "Gerar PDF das listas", free: false, premium: true, complete: true },
  { label: "Dissertativas corrigidas por IA", free: false, premium: true, complete: true },
  { label: "Correção de redação por IA", free: false, premium: true, complete: true },
  { label: "Resolução de questões por IA", free: false, premium: false, complete: true },
  { label: "Gerar simulados", free: false, premium: false, complete: true },
  { label: "Estatísticas avançadas", free: false, premium: false, complete: true },
  { label: "Resetar questões", free: false, premium: true, complete: true },
  { label: "Suporte prioritário", free: false, premium: true, complete: true },
];

export const PLAN_TAGLINE: Record<PlanKey, string> = {
  free: "Para começar a estudar",
  premium: "Para quem estuda todo dia",
  complete: "Tudo liberado, com IA",
};

export function planKeyOf(planType: string | null | undefined): PlanKey {
  const value = planType?.toLowerCase();
  return value === "premium" || value === "complete" ? value : "free";
}
