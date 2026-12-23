import { Flame } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const WEEK = 7;

export default function StudyRhythmCard({ streak }: { streak: number }) {
  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold">Seu ritmo</h2>
      <p className="mt-1 text-sm text-muted-foreground">Consistência é o que traz resultado.</p>

      <p className="mt-5 flex items-center gap-2.5">
        <Flame
          className={cn("size-7", streak > 0 ? "fill-warning/25 text-warning" : "text-muted-foreground")}
          strokeWidth={1.75}
        />
        <span className="text-3xl font-semibold tabular-nums">{streak.toLocaleString("pt-BR")}</span>
        <span className="text-sm text-muted-foreground">{streak === 1 ? "dia seguido" : "dias seguidos"}</span>
      </p>

      <div className="mt-4 flex gap-1.5" aria-hidden>
        {Array.from({ length: WEEK }, (_, index) => (
          <span key={index} className={cn("h-1.5 flex-1 rounded-full", index < streak ? "bg-warning" : "bg-muted")} />
        ))}
      </div>
      <p className="mt-2.5 text-sm text-muted-foreground">
        Meta semanal:{" "}
        <span className="font-medium tabular-nums text-foreground">
          {Math.min(streak, WEEK)} de {WEEK} dias
        </span>
      </p>
    </Card>
  );
}
