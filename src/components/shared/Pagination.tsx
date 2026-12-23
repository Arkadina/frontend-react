import type { ComponentProps } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

type PaginationProps = {
  /** Página atual, começando em 0. */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Endereço de cada página. Com ele os botões viram links, que o Google consegue seguir. */
  hrefFor?: (page: number) => string;
  disabled?: boolean;
};

/** Números a mostrar: primeira, última e vizinhas da atual; `null` vira reticências. */
function pageItems(page: number, totalPages: number): (number | null)[] {
  const pages = new Set([0, totalPages - 1, page - 1, page, page + 1]);
  // Perto das pontas, mostra uma vizinha a mais para a barra não encolher.
  if (page <= 2) [1, 2, 3].forEach((p) => pages.add(p));
  if (page >= totalPages - 3) [totalPages - 4, totalPages - 3, totalPages - 2].forEach((p) => pages.add(p));

  const sorted = [...pages].filter((p) => p >= 0 && p < totalPages).sort((a, b) => a - b);
  const items: (number | null)[] = [];
  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) items.push(null);
    items.push(p);
  });
  return items;
}

const BUTTON =
  "grid h-9 min-w-9 place-items-center rounded-md px-2.5 text-sm tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-40";

type PageControlProps = Omit<ComponentProps<"button">, "onClick" | "onSelect" | "type"> & {
  href?: string;
  onSelect: () => void;
};

/** Um item da paginação: link quando há endereço, botão quando não há (ou está desativado). */
function PageControl({ href, onSelect, disabled, className, children, ...props }: PageControlProps) {
  if (!href || disabled) {
    return (
      <button type="button" disabled={disabled} onClick={onSelect} className={className} {...props}>
        {children}
      </button>
    );
  }

  return (
    <a
      href={href}
      aria-label={props["aria-label"]}
      aria-current={props["aria-current"]}
      className={className}
      onClick={(event) => {
        // Ctrl/Cmd/Shift + clique continua abrindo em outra aba ou janela.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onSelect();
      }}
    >
      {children}
    </a>
  );
}

export default function Pagination({ page, totalPages, onPageChange, hrefFor, disabled }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Paginação" className="mt-2 mb-10 flex flex-col items-center gap-3 print:hidden">
      <ul className="flex flex-wrap items-center justify-center gap-1">
        <li>
          <PageControl
            aria-label="Página anterior"
            href={hrefFor?.(page - 1)}
            disabled={disabled || page === 0}
            onSelect={() => onPageChange(page - 1)}
            className={cn(BUTTON, "gap-1 text-foreground/75 hover:bg-card hover:text-foreground")}
          >
            <ChevronLeft className="size-4" />
          </PageControl>
        </li>

        {pageItems(page, totalPages).map((item, index) =>
          item === null ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-sm text-muted-foreground">
              …
            </li>
          ) : (
            <li key={item}>
              <PageControl
                aria-label={`Página ${item + 1}`}
                href={hrefFor?.(item)}
                aria-current={item === page ? "page" : undefined}
                disabled={disabled && item !== page}
                onSelect={() => item !== page && onPageChange(item)}
                className={cn(
                  BUTTON,
                  item === page
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-foreground/85 hover:bg-card hover:text-foreground",
                )}
              >
                {(item + 1).toLocaleString("pt-BR")}
              </PageControl>
            </li>
          ),
        )}

        <li>
          <PageControl
            aria-label="Próxima página"
            href={hrefFor?.(page + 1)}
            disabled={disabled || page >= totalPages - 1}
            onSelect={() => onPageChange(page + 1)}
            className={cn(BUTTON, "text-foreground/75 hover:bg-card hover:text-foreground")}
          >
            <ChevronRight className="size-4" />
          </PageControl>
        </li>
      </ul>

      <p className="text-xs text-muted-foreground">
        Página {(page + 1).toLocaleString("pt-BR")} de {totalPages.toLocaleString("pt-BR")}
      </p>
    </nav>
  );
}
