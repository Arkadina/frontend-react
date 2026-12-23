import { usePlansDialog } from "@/stores/plansDialog";
import { useState, type ReactElement } from "react";
import { ArrowRight, Check, Lock } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { USER_PLANS } from "@/layouts/app/header/UserPlanBadge";
import { cn } from "@/lib/utils";

interface PlanPopoverProps {
  children?: ReactElement;
  title: string;
  description: string;
  enabled?: boolean;
  planType?: "complete" | "premium";
  /** Benefícios listados no popover. Sem isso, usa os do plano. */
  features?: string[];
}

const PLAN_FEATURES: Record<"complete" | "premium", string[]> = {
  premium: ["Questões sem limite diário", "Correção de redação por IA", "Listas em PDF e até 7 simulados por mês"],
  complete: ["Chat com IA em cada questão", "Correção de redação por IA", "Listas e simulados sem limite"],
};

const PLAN_TONE = {
  premium: {
    tile: "bg-primary text-primary-foreground",
    badge: "bg-primary-soft text-primary-soft-foreground",
    check: "text-primary",
    button: "bg-primary hover:bg-primary/90",
  },
  complete: {
    tile: "bg-primary text-primary-foreground",
    badge: "bg-primary-soft text-primary-soft-foreground",
    check: "text-primary",
    button: "bg-primary hover:bg-primary/90",
  },
};

function PlanPopover({ children, title, description, enabled, planType = "complete", features }: PlanPopoverProps) {
  const [open, setOpen] = useState(false);
  const plan = USER_PLANS[planType];
  const tone = PLAN_TONE[planType];
  const PlanIcon = plan.icon;

  return (
    <Popover open={enabled && open} onOpenChange={(next) => enabled && setOpen(next)}>
      <PopoverTrigger render={children} />
      <PopoverContent
        align="center"
        side="bottom"
        sideOffset={8}
        className="w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-xl p-0"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <span className={cn("flex size-11 items-center justify-center rounded-xl", tone.tile)}>
              <PlanIcon className="size-5" />
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                tone.badge,
              )}
            >
              <Lock className="size-3" />
              {plan.label}
            </span>
          </div>

          <h3 className="mt-4 text-base font-semibold tracking-tight">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>

          <ul className="mt-4 space-y-2">
            {(features ?? PLAN_FEATURES[planType]).map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm">
                <Check className={cn("mt-0.5 size-4 shrink-0", tone.check)} />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 border-t border-border/60 bg-muted/30 p-3">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Agora não
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              usePlansDialog.getState().openPlans("plans");
            }}
            className={cn(
              "ml-auto inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-colors",
              tone.button,
            )}
          >
            Ver plano {plan.label}
            <ArrowRight className="size-4" />
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default PlanPopover;
