import { CheckCircle2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

function ListIsCompleted({ isCompleted }: { isCompleted: boolean }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium transition-colors",
        isCompleted ? ["bg-success/10 text-success", ""] : ["bg-primary-soft text-primary-soft-foreground", ""],
      )}
    >
      {isCompleted ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
      {isCompleted ? "Concluída" : "Em andamento"}
    </div>
  );
}

export default ListIsCompleted;
