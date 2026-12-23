import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Floating bar shown while a form has unsaved changes. Its button submits the surrounding form,
 * or the form whose id is `form` when the bar is rendered outside it.
 */
export function SaveBar({
  visible,
  isSaving,
  label,
  onDiscard,
  form,
}: {
  form?: string;
  visible: boolean;
  isSaving: boolean;
  label: string;
  onDiscard?: () => void;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-4 z-20 transition-all duration-200",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
      aria-hidden={!visible}
    >
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 backdrop-blur">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="size-2 rounded-full bg-warning" aria-hidden />
          Alterações não salvas
        </span>
        <div className="flex gap-2">
          {onDiscard && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onDiscard}
              disabled={isSaving}
              tabIndex={visible ? 0 : -1}
            >
              Descartar
            </Button>
          )}
          <Button type="submit" form={form} size="sm" disabled={isSaving} tabIndex={visible ? 0 : -1}>
            {isSaving && <Loader2 className="size-4 animate-spin" />}
            {label}
          </Button>
        </div>
      </div>
    </div>
  );
}
