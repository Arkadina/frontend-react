import { usePlansDialog } from "@/stores/plansDialog";
import { useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Lock,
  Minus,
  CheckCircle2,
  Pencil,
  Plus,
  Sun,
  Target,
  TrendingUp,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";
import { useQuestionProgress, useRefreshQuestionProgress } from "@/hooks/user/useQuestionProgress";

const DAILY_PRESETS = [10, 20, 30, 50];
const WEEKLY_PRESETS = [50, 100, 150, 250];

type Tone = "amber" | "violet";

const TONES: Record<Tone, { tile: string; bar: string }> = {
  amber: { tile: "bg-warning/10 text-warning-strong", bar: "bg-warning" },
  violet: { tile: "bg-primary-soft text-primary-soft-foreground", bar: "bg-primary" },
};

function GoalRow({
  icon: Icon,
  label,
  count,
  goal,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  count: number;
  goal: number | null;
  tone: Tone;
}) {
  const done = goal != null && count >= goal;
  const percent = goal ? Math.min(100, (count / goal) * 100) : 0;
  const colors = TONES[tone];

  const status =
    goal == null ? (
      <span className="text-muted-foreground">Sem meta definida</span>
    ) : done ? (
      <span className="flex items-center gap-1 font-medium text-success">
        <CheckCircle2 className="size-3" />
        Meta batida{count > goal ? ` (+${count - goal})` : ""}
      </span>
    ) : (
      <span className="flex items-center gap-1 text-muted-foreground">
        <TrendingUp className="size-3" />
        Faltam {goal - count} {goal - count === 1 ? "questão" : "questões"}
      </span>
    );

  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors",
          done ? "bg-success/10 text-success" : colors.tile,
        )}
      >
        {done ? <Trophy className="size-5" /> : <Icon className="size-5" />}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium">{label}</span>
          <span className="text-sm font-semibold tabular-nums">
            {count}
            {goal != null && <span className="font-normal text-muted-foreground"> / {goal}</span>}
          </span>
        </div>
        {goal != null && (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full transition-all", done ? "bg-success" : colors.bar)}
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
        <p className="mt-1 text-xs">{status}</p>
      </div>
    </div>
  );
}

export default function QuestionGoalsCard() {
  const userId = useUserStore((state) => state.user?.id);
  const { progress, isLoading } = useQuestionProgress();
  const refresh = useRefreshQuestionProgress();

  const [open, setOpen] = useState(false);
  const [daily, setDaily] = useState<number | null>(null);
  const [weekly, setWeekly] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const hasGoals = progress?.dailyGoal != null || progress?.weeklyGoal != null;
  const limit = progress?.dailyLimit ?? null;

  function openEditor() {
    setDaily(progress?.dailyGoal ?? null);
    setWeekly(progress?.weeklyGoal ?? null);
    setOpen(true);
  }

  async function save() {
    if (!userId) return;
    const dailyGoal = daily;
    const weeklyGoal = weekly;

    setSaving(true);
    const { error } = await createClient()
      .from("user_question_goals")
      .upsert(
        { user_id: userId, daily_goal: dailyGoal, weekly_goal: weeklyGoal, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
    setSaving(false);

    if (error) {
      console.error("Erro ao salvar metas:", error);
      toast.error("Não foi possível salvar suas metas.");
      return;
    }
    toast.success("Metas atualizadas.");
    setOpen(false);
    refresh();
  }

  return (
    <Card>
      <CardContent className="p-5">
        <h2 className="text-base font-semibold">Metas de questões</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {hasGoals ? "Seu progresso de hoje e da semana." : "Defina quantas questões quer fazer."}
        </p>

        <div className="mt-5 space-y-4">
          {isLoading ? (
            <>
              <div className="h-12 animate-pulse rounded-xl bg-muted" />
              <div className="h-12 animate-pulse rounded-xl bg-muted" />
            </>
          ) : (
            <>
              <GoalRow
                icon={Sun}
                tone="amber"
                label="Hoje"
                count={progress?.todayCount ?? 0}
                goal={progress?.dailyGoal ?? null}
              />
              <GoalRow
                icon={CalendarDays}
                tone="violet"
                label="Esta semana"
                count={progress?.weekCount ?? 0}
                goal={progress?.weeklyGoal ?? null}
              />
            </>
          )}
        </div>

        {limit != null && (
          <button
            type="button"
            onClick={() => usePlansDialog.getState().openPlans("plans")}
            className="group mt-4 flex w-full items-center text-left gap-2.5 rounded-xl bg-muted/60 px-3 py-2.5 text-xs transition-colors hover:bg-muted"
          >
            <Lock className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="flex-1 text-muted-foreground">
              Plano Free:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {Math.min(progress?.limitUsed ?? 0, limit)}/{limit}
              </span>{" "}
              questões hoje
            </span>
            <span className="flex items-center gap-1 font-medium text-primary">
              <Zap className="size-3" />
              Sem limite
            </span>
          </button>
        )}

        <Button variant="outline" onClick={openEditor} className="mt-4 w-full">
          <Pencil className="size-3.5" />
          {hasGoals ? "Editar metas" : "Definir metas"}
        </Button>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 overflow-hidden [--dialog-p:0px] sm:max-w-md">
          <DialogHeader className="flex-row items-center gap-3 space-y-0 border-b border-border/60 px-6 py-5 text-left">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <Target className="size-5 text-primary" />
            </span>
            <div>
              <DialogTitle className="text-base">Metas de questões</DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">
                Questões avulsas, listas e simulados contam para as metas.
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="space-y-3 px-6 py-5">
            <GoalSection
              icon={Sun}
              tone="amber"
              title="Meta diária"
              subtitle="Renova todo dia à meia-noite"
              value={daily}
              onChange={setDaily}
              presets={DAILY_PRESETS}
              step={5}
              max={500}
              defaultValue={20}
              hint={(v) => `≈ ${v * 7} questões por semana`}
              warning={
                limit != null && daily != null && daily > limit
                  ? `No plano Free, só ${limit} questões avulsas por dia entram. Simulados não têm limite.`
                  : null
              }
            />
            <GoalSection
              icon={CalendarDays}
              tone="violet"
              title="Meta semanal"
              subtitle="De segunda a domingo"
              value={weekly}
              onChange={setWeekly}
              presets={WEEKLY_PRESETS}
              step={10}
              max={3500}
              defaultValue={100}
              hint={(v) => `≈ ${Math.ceil(v / 7)} questões por dia`}
              warning={
                daily != null && weekly != null && weekly < daily ? "A meta semanal está menor que a diária." : null
              }
            />
          </div>

          <DialogFooter className="gap-2 border-t border-border/60 bg-muted/30 px-6 py-4 sm:space-x-0">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? "Salvando…" : "Salvar metas"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function GoalSection({
  icon: Icon,
  tone,
  title,
  subtitle,
  value,
  onChange,
  presets,
  step,
  max,
  defaultValue,
  hint,
  warning,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  subtitle: string;
  value: number | null;
  onChange: (value: number | null) => void;
  presets: number[];
  step: number;
  max: number;
  defaultValue: number;
  hint: (value: number) => string;
  warning: string | null;
}) {
  const enabled = value != null;
  const clamp = (n: number) => Math.min(max, Math.max(1, Math.round(n)));

  return (
    <section
      className={cn(
        "rounded-xl border p-4 transition-colors",
        enabled ? "border-border bg-card" : "border-dashed border-border/80",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
              enabled ? TONES[tone].tile : "bg-muted text-muted-foreground",
            )}
          >
            <Icon className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        <Switch
          checked={enabled}
          onCheckedChange={(checked) => onChange(checked ? defaultValue : null)}
          aria-label={`Ativar ${title.toLowerCase()}`}
          className={tone === "amber" ? "data-checked:bg-warning" : "data-checked:bg-primary"}
        />
      </div>

      {enabled && (
        <div className="mt-4">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Diminuir"
              disabled={value <= 1}
              onClick={() => onChange(clamp(value - step))}
              className="size-9 shrink-0 rounded-xl"
            >
              <Minus className="size-4" />
            </Button>
            <div className="flex flex-1 items-baseline justify-center gap-1.5">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={max}
                value={value}
                onChange={(e) => onChange(clamp(Number(e.target.value) || 1))}
                aria-label={title}
                className="w-20 bg-transparent text-center text-3xl font-semibold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <span className="text-sm text-muted-foreground">questões</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Aumentar"
              disabled={value >= max}
              onClick={() => onChange(clamp(value + step))}
              className="size-9 shrink-0 rounded-xl"
            >
              <Plus className="size-4" />
            </Button>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange(preset)}
                className={cn(
                  "rounded-lg border py-1.5 text-xs font-medium tabular-nums transition-colors",
                  value === preset
                    ? tone === "amber"
                      ? "border-warning bg-warning/10 text-warning-strong"
                      : "border-primary bg-primary-soft text-primary-soft-foreground"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                {preset}
              </button>
            ))}
          </div>

          <p className={cn("mt-3 text-xs", warning ? "text-warning-strong" : "text-muted-foreground")}>
            {warning ? <AlertTriangle className="mr-1 inline size-3 -translate-y-px" /> : null}
            {warning ?? hint(value)}
          </p>
        </div>
      )}
    </section>
  );
}
