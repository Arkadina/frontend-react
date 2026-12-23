import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type QuestionButtonBottomProps = ComponentProps<typeof Button> & { active?: boolean };

/** Botão do rodapé do card de questão (gabarito, IA, comentários, estatísticas...). */
export function QuestionButtonBottom({ className, active = false, ...props }: QuestionButtonBottomProps) {
  return (
    <Button
      variant="ghost"
      aria-pressed={active}
      className={cn(
        "relative flex h-auto min-h-12 flex-1 basis-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-none px-3 py-3 text-xs font-normal transition-colors sm:gap-2 sm:text-sm",
        "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:transition-colors",
        active
          ? "bg-primary/10 text-primary after:bg-primary hover:bg-primary/15 hover:text-primary"
          : "text-muted-foreground after:bg-transparent hover:bg-muted/60 hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}
