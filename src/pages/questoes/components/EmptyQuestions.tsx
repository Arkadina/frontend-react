import type { ReactNode } from "react";
import { FileSearch, type LucideIcon } from "lucide-react";

interface EmptyQuestionsProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  /** Botões com a saída (ex.: "Limpar filtros"). */
  children?: ReactNode;
}

export function EmptyQuestions({
  title = "Nenhuma questão encontrada",
  description = "Tente ajustar os filtros ou realizar uma nova busca.",
  icon: Icon = FileSearch,
  children,
}: EmptyQuestionsProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-muted">
        <Icon className="size-7 text-muted-foreground" strokeWidth={1.75} />
      </div>

      <div className="max-w-md space-y-1">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {children && <div className="flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
