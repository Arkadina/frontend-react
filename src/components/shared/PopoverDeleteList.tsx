import type { ReactElement } from "react";
import { AlertTriangle } from "lucide-react";

import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

type PopoverDeleteListProps = {
  title: string;
  description: string;
  onConfirm: () => void;
  children: ReactElement;
};

function PopoverDeleteList({ title, description, onConfirm, children }: PopoverDeleteListProps) {
  return (
    <Popover>
      <PopoverTrigger render={children} />
      <PopoverContent
        className="w-[320px] p-0 overflow-hidden rounded-xl border-border/60"
        align="end"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col">
          {/* Header Area */}
          <div className="p-5 flex flex-col items-center text-center gap-3">
            <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center shrink-0 mb-1">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>

            <div className="space-y-1.5">
              <h4 className="font-semibold text-foreground tracking-tight">{title}</h4>
              <p className="text-sm text-muted-foreground leading-relaxed px-2">{description}</p>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center gap-2 p-3 bg-muted/30 border-t border-border/50">
            <PopoverClose
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-1 h-9 font-normal text-muted-foreground hover:text-foreground"
                >
                  Cancelar
                </Button>
              }
            />

            <PopoverClose
              render={
                <Button variant="destructive" size="sm" className="flex-1 h-9" onClick={onConfirm}>
                  Excluir
                </Button>
              }
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default PopoverDeleteList;
