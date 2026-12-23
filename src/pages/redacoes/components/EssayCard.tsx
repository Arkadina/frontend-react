import { ArrowRight, PenLine } from "lucide-react";

import type { Essay } from "@/types/essay";
import DeleteEssayDialog from "@/pages/redacoes/components/dialog/DeleteEssayDialog";
import EditEssayDialog from "@/pages/redacoes/components/dialog/EditEssayDialog";

export type EssayStatus = "not_started" | "in_progress" | "completed";

const STATUS_LABEL: Record<EssayStatus, string> = {
  not_started: "Pronta para começar",
  in_progress: "Em andamento",
  completed: "Concluída",
};

type Props = {
  essay: Essay;
  isSelected: boolean;
  status?: EssayStatus;
  showStatusInsteadOfYear?: boolean;
  userEssayId?: string;
  onSelect: (id: string, userEssayId?: string) => void;
  /** Ações administrativas (editar/excluir) fora do botão de seleção. */
  isAdmin: boolean;
  onUpdated: (essay: Essay) => void;
  onDeleted: (essay: Essay) => void;
};

export default function EssayCard({
  essay,
  isSelected,
  status = "not_started",
  showStatusInsteadOfYear = false,
  userEssayId,
  onSelect,
  isAdmin,
  onUpdated,
  onDeleted,
}: Props) {
  return (
    <article
      className={`group relative flex h-full min-h-52 flex-col rounded-xl border bg-card text-card-foreground transition-colors cursor-pointer ${
        isSelected ? "border-primary ring-2 ring-primary/15" : "border-border hover:border-primary/20"
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          onSelect(essay.id, userEssayId);
        }}
        onClick={() => onSelect(essay.id, userEssayId)}
        aria-current={isSelected ? "true" : undefined}
        className="flex flex-1 flex-col rounded-xl p-5 text-left focus-visible:outline-none focus-visible:ring-2  sm:p-5"
      >
        <div className={`flex items-center justify-between gap-3`}>
          <span className={`rounded-md px-2.5 py-1 text-xs font-semibold bg-muted text-muted-foreground`}>
            {essay.institution}
          </span>
          {showStatusInsteadOfYear ? (
            <span
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                status === "completed" ? "bg-success/10 text-success" : "bg-warning/10 text-warning-strong"
              }`}
            >
              {STATUS_LABEL[status]}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">{essay.year}</span>
          )}
        </div>

        <h3 className="mt-4 line-clamp-3 text-base font-semibold leading-snug tracking-tight text-foreground group-hover:text-primary-soft-foreground">
          {essay.title}
        </h3>

        {essay.category && <p className="mt-2 text-sm text-muted-foreground">{essay.category}</p>}

        {essay.type && (
          <span className="inline-flex items-center gap-2 text-xs text-muted-foreground mt-2">{essay.type}</span>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-6">
          <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <PenLine className="size-3.5" />
            {isSelected ? "Em leitura" : showStatusInsteadOfYear ? "Sua redação" : STATUS_LABEL[status]}
          </span>
          {isAdmin ? (
            <div className=" flex items-center gap-1 md:opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
              <EditEssayDialog essay={essay} onUpdated={onUpdated} />
              <DeleteEssayDialog essay={essay} onDeleted={() => onDeleted?.(essay)} />
            </div>
          ) : null}

          <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
        </div>
      </div>
    </article>
  );
}
