import { useEffect, useMemo, useState } from "react";
import { Check, CreditCard, Loader2, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import { createClient } from "@/utils/supabase/client";
import { PixPayment } from "@/pages/planos/components/PixPayment";
import { PaymentSuccess } from "@/pages/planos/components/PaymentSuccess";

import { cn } from "@/lib/utils";
import { USER_PLANS } from "@/layouts/app/header/UserPlanBadge";
import { plans, type BillingType } from "@/pages/planos/components/pricing";
import { useUserStore } from "@/providers/UserStoreProvider";

type CheckoutStep = "checkout" | "pix" | "success";

interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: "premium" | "complete";
  billing: BillingType;
}

type PaymentMethodId = "pix" | "card";

type PaymentMethod = {
  id: PaymentMethodId;
  title: string;
  description: string;
  icon: React.ComponentType<{
    className?: string;
    strokeWidth?: number;
  }>;
  isAvailable: boolean;
};

const paymentMethods: PaymentMethod[] = [
  {
    id: "pix",
    title: "Pix",
    description: "Aprovação imediata",
    icon: QrCode,
    isAvailable: true,
  },
  {
    id: "card",
    title: "Cartão",
    description: "Em breve",
    icon: CreditCard,
    isAvailable: false,
  },
];

type Customer = {
  name: string;
  email: string;
  cpf: string;
};

type PixData = {
  payment_id: string;
  qr_code: string;
  qr_code_base64: string;
  expires_at: string;
  amount: number;
  receiver_name: string;
  receiver_document?: string;
};

type PaymentData = {
  amount: number;
  plan: "premium" | "complete";
  method: string;
  paidAt: string;
  expiresAt: string;
};

export default function CheckoutDialog({ open, onOpenChange, plan, billing }: CheckoutDialogProps) {
  const user = useUserStore((state) => state.user);

  const [method, setMethod] = useState<PaymentMethodId>("pix");
  const [step, setStep] = useState<CheckoutStep>("checkout");
  const [pixData, setPixData] = useState<PixData | null>(null);
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [customer, setCustomer] = useState<Customer>({
    name: "",
    email: "",
    cpf: "",
  });

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    if (!user?.email) return;

    setCustomer((prev) => ({
      ...prev,
      email: user.email ?? "",
    }));
  }, [user?.email]);

  useEffect(() => {
    if (open) return;

    const timeout = window.setTimeout(() => {
      setStep("checkout");
      setPixData(null);
      setPaymentData(null);
      setIsLoading(false);
      setMethod("pix");

      setCustomer((prev) => ({
        name: "",
        cpf: "",
        email: user?.email ?? prev.email ?? "",
      }));
    }, 200);

    return () => window.clearTimeout(timeout);
  }, [open, user?.email]);

  const summary = useMemo(() => {
    if (billing === "monthly") {
      const planData = plans.monthly[plan];
      const total = parsePrice(planData.price);

      return {
        subtotal: total,
        discount: 0,
        total,
        hasDiscount: false,
      };
    }

    const planData = plans[billing][plan];

    const subtotal = parsePrice(planData.full_price);

    const discount = (subtotal * planData.discountPorcentage) / 100;

    return {
      subtotal,
      discount,
      total: subtotal - discount,
      hasDiscount: discount > 0,
    };
  }, [billing, plan]);

  if (!plan || !summary) {
    return null;
  }

  const PlanIcon = USER_PLANS[plan].icon;

  function parsePrice(price: string): number {
    return Number(price.replace(/[^\d,]/g, "").replace(",", "."));
  }

  function formatPrice(value: number): string {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function isValidCPF(value: string): boolean {
    const cpf = value.replace(/\D/g, "");

    if (cpf.length !== 11) return false;

    if (/^(\d)\1+$/.test(cpf)) {
      return false;
    }

    let sum = 0;

    for (let i = 0; i < 9; i++) {
      sum += Number(cpf[i]) * (10 - i);
    }

    let digit = (sum * 10) % 11;

    if (digit === 10) {
      digit = 0;
    }

    if (digit !== Number(cpf[9])) {
      return false;
    }

    sum = 0;

    for (let i = 0; i < 10; i++) {
      sum += Number(cpf[i]) * (11 - i);
    }

    digit = (sum * 10) % 11;

    if (digit === 10) {
      digit = 0;
    }

    return digit === Number(cpf[10]);
  }

  function formatCPF(value: string): string {
    return value
      .replace(/\D/g, "")
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }

  function updateCustomer(field: keyof Customer, value: string) {
    setCustomer((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  async function handlePIXPayment() {
    if (isLoading) return;

    const name = customer.name.trim();
    const email = customer.email.trim();
    const cpf = customer.cpf.trim();

    if (!name || !email || !cpf) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    if (!isValidCPF(cpf)) {
      toast.error("CPF inválido. Verifique os números informados.");
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("mercadopago-pix-checkout", {
        body: {
          plan: `${plan}_${billing}`,
          name,
          email,
          cpf,
        },
      });

      if (error) {
        throw error;
      }

      if (!data?.payment_id || !data?.qr_code) {
        throw new Error("Não foi possível gerar o pagamento.");
      }

      setPixData({
        payment_id: data.payment_id,
        qr_code: data.qr_code,
        qr_code_base64: data.qr_code_base64,
        expires_at: data.date_of_expiration,
        amount: Number(data.transaction_amount) || summary.total,
        receiver_name: data.receiver_name,
        receiver_document: data.receiver_document,
      });

      setStep("pix");
    } catch (error) {
      console.error("Erro ao gerar pagamento PIX:", error);

      toast.error("Não foi possível gerar o Pix. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleOpenChange(value: boolean) {
    if (isLoading) return;

    onOpenChange(value);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          "w-[calc(100%-24px)] sm:max-w-5xl overflow-hidden [--dialog-p:0px]",
          "border border-border/60",
          "bg-card",
          "",
          "dark/[0.06]",
          "",
          "dark/40",
          step === "success" && "sm:max-w-md bg-transparent dark dark",
        )}
      >
        <AnimatePresence mode="wait">
          {step === "success" && paymentData ? (
            <motion.div
              key="success"
              initial={{
                opacity: 0,
                scale: 0.97,
              }}
              animate={{
                opacity: 1,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                scale: 0.97,
              }}
              transition={{ duration: 0.2 }}
            >
              <PaymentSuccess {...paymentData} onClose={() => onOpenChange(false)} />
            </motion.div>
          ) : step === "pix" && pixData ? (
            <motion.div
              key="pix"
              initial={{
                opacity: 0,
                x: 12,
              }}
              animate={{
                opacity: 1,
                x: 0,
              }}
              exit={{
                opacity: 0,
                x: -12,
              }}
              transition={{ duration: 0.2 }}
            >
              <PixPayment pix={pixData} setStep={setStep} setPaymentData={setPaymentData} />
            </motion.div>
          ) : (
            <motion.div
              key="checkout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="grid lg:grid-cols-[1fr_360px]"
            >
              {/* LEFT */}
              <div className="p-6 sm:p-8 lg:p-9">
                <DialogHeader className="text-left">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <DialogTitle className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                        Finalizar assinatura
                      </DialogTitle>

                      <p className="mt-1.5 text-sm leading-5 text-muted-foreground">
                        Preencha seus dados para continuar com o pagamento.
                      </p>
                    </div>

                    <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted sm:flex">
                      <ShieldCheck className="h-5 w-5 text-foreground/75" />
                    </div>
                  </div>
                </DialogHeader>

                <div className="mt-8 space-y-8">
                  {/* PAYMENT METHOD */}
                  <section>
                    <div className="mb-3.5">
                      <h3 className="text-sm font-semibold text-foreground">Forma de pagamento</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">Escolha como deseja pagar sua assinatura.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {paymentMethods.map((item) => {
                        const MethodIcon = item.icon;
                        const selected = method === item.id;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={!item.isAvailable}
                            onClick={() => {
                              if (item.isAvailable) {
                                setMethod(item.id);
                              }
                            }}
                            className={cn(
                              "group relative flex min-h-[112px] flex-col items-start justify-between rounded-xl p-4 text-left transition-all",
                              "ring-1",
                              selected && item.isAvailable
                                ? "bg-muted/50 ring-border"
                                : "bg-card ring-border hover:bg-muted/50 dark:bg-transparent",
                              !item.isAvailable && "cursor-not-allowed opacity-50",
                            )}
                          >
                            <div className="flex w-full items-start justify-between">
                              <div
                                className={cn(
                                  "flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                                  selected && item.isAvailable
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-muted-foreground",
                                )}
                              >
                                <MethodIcon className="h-4 w-4" strokeWidth={item.id === "card" ? 1.7 : 2} />
                              </div>

                              {selected && item.isAvailable && (
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                  <Check className="h-3 w-3" />
                                </span>
                              )}

                              {!item.isAvailable && (
                                <span className="rounded-full bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground">
                                  Em breve
                                </span>
                              )}
                            </div>

                            <div>
                              <p className="text-sm font-semibold text-foreground">{item.title}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* CUSTOMER */}
                  <section>
                    <div className="mb-3.5">
                      <h3 className="text-sm font-semibold text-foreground">Seus dados</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Usaremos essas informações para identificar o pagamento.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor="checkout-name"
                          className="mb-1.5 block text-xs font-medium text-muted-foreground"
                        >
                          Nome completo
                        </label>

                        <input
                          id="checkout-name"
                          type="text"
                          autoComplete="name"
                          placeholder="Digite seu nome completo"
                          value={customer.name}
                          onChange={(event) => updateCustomer("name", event.target.value)}
                          className="h-11 w-full rounded-xl bg-muted/50 px-3.5 text-sm text-muted-foreground outline-none ring-1 ring-border transition-all placeholder:text-muted-foreground focus:bg-card focus:ring-border"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-email"
                          className="mb-1.5 block text-xs font-medium text-muted-foreground"
                        >
                          E-mail
                        </label>

                        <input
                          id="checkout-email"
                          type="email"
                          autoComplete="email"
                          placeholder="seu@email.com"
                          value={customer.email}
                          disabled={!!user?.email}
                          onChange={(event) => updateCustomer("email", event.target.value)}
                          className="h-11 w-full rounded-xl bg-muted/50 px-3.5 text-sm text-muted-foreground outline-none ring-1 ring-border transition-all placeholder:text-muted-foreground focus:bg-card focus:ring-border"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-cpf"
                          className="mb-1.5 block text-xs font-medium text-muted-foreground"
                        >
                          CPF
                        </label>

                        <input
                          id="checkout-cpf"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          placeholder="000.000.000-00"
                          value={customer.cpf}
                          onChange={(event) => updateCustomer("cpf", formatCPF(event.target.value))}
                          className="h-11 w-full rounded-xl bg-muted/50 px-3.5 text-sm text-muted-foreground outline-none ring-1 ring-border transition-all placeholder:text-muted-foreground focus:bg-card focus:ring-border"
                        />
                      </div>
                    </div>
                  </section>
                </div>
              </div>

              {/* RIGHT */}
              <aside className="flex flex-col bg-muted/50 p-6 sm:p-8 lg:p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Resumo</p>

                    <p className="mt-0.5 text-xs text-muted-foreground">Sua assinatura</p>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1.5 text-xs font-semibold text-success">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Seguro
                  </div>
                </div>

                {/* PLAN */}
                <div className="mt-6 rounded-xl bg-card p-4 ring-1 ring-border">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                      <PlanIcon className={cn("h-5 w-5", USER_PLANS[plan].classNames)} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold capitalize text-foreground">Plano {plan}</p>
                    </div>
                  </div>
                </div>

                {/* PRICES */}
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Subtotal</span>
                    <span className="text-xs font-medium text-muted-foreground">{formatPrice(summary.subtotal)}</span>
                  </div>

                  {summary.hasDiscount && (
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-success">
                        <Sparkles className="h-3 w-3" />
                        Desconto
                      </span>

                      <span className="text-xs font-semibold text-success">-{formatPrice(summary.discount)}</span>
                    </div>
                  )}
                </div>

                <div className="my-5 h-px bg-border" />

                {/* TOTAL */}
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Pagamento único</p>
                  </div>

                  <p className="text-2xl font-semibold tracking-tight text-foreground">{formatPrice(summary.total)}</p>
                </div>

                <div className="mt-auto pt-8">
                  <Button
                    type="button"
                    onClick={handlePIXPayment}
                    disabled={isLoading || method !== "pix"}
                    className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Gerando Pix...
                      </>
                    ) : (
                      <>
                        <QrCode className="mr-2 h-4 w-4" />
                        Gerar Pix
                      </>
                    )}
                  </Button>

                  <div className="mt-3 flex items-start justify-center gap-1.5 text-center">
                    <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" />
                    <p className="text-xs leading-4 text-muted-foreground">
                      Pagamento processado com segurança pelo Mercado Pago. Ao continuar, você concorda com os Termos de
                      Uso.
                    </p>
                  </div>
                </div>
              </aside>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
