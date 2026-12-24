import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { cn } from "@/lib/utils";

export type Crumb = {
  label: string;
  /** Sem href: é a página atual (último item). */
  href?: string;
};

type PageHeaderProps = {
  /** Itens depois de "Início". O último é a página atual. */
  breadcrumb: Crumb[];
  title: ReactNode;
  description?: ReactNode;
  /** Botões à direita do título. */
  actions?: ReactNode;
  /** Conteúdo extra abaixo do título (selos, metadados). */
  children?: ReactNode;
  className?: string;
  /**
   * "band": faixa branca de ponta a ponta, separada do conteúdo. "attached": a faixa emenda no bloco seguinte.
   * "plain": sem faixa, para quando o cabeçalho já está dentro do conteúdo.
   */
  variant?: "band" | "attached" | "plain";
};

/** Cabeçalho das páginas do app: o mesmo do site público, com espaço para ações. */
export default function PageHeader({
  breadcrumb,
  title,
  description,
  actions,
  children,
  className,
  variant = "band",
}: PageHeaderProps) {
  const items: Crumb[] = [{ label: "Início", href: "/" }, ...breadcrumb];

  const header = (
    <header className={cn("page-container py-6", className)}>
      <nav aria-label="Navegação estrutural">
        <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
                {item.href && !isLast ? (
                  <Link to={item.href} className="transition-colors hover:text-primary-soft-foreground">
                    {item.label}
                  </Link>
                ) : (
                  <span aria-current={isLast ? "page" : undefined} className="truncate text-foreground">
                    {item.label}
                  </span>
                )}
                {!isLast && <span aria-hidden="true">/</span>}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem] sm:leading-[2.125rem]">
            {title}
          </h1>
          {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );

  if (variant === "plain") return header;

  return <div className={cn("bg-background", variant === "band" && "mb-6 border-b border-border")}>{header}</div>;
}
