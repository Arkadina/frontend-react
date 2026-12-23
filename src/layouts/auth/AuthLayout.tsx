import { ArrowLeft } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";

import Brand from "@/components/shared/Brand";
import { SITE_URL } from "@/constants/origin";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/login", label: "Entrar" },
  { to: "/signup", label: "Criar conta" },
];

/** Moldura das páginas de autenticação: mensagem à esquerda (desktop) e formulário à direita. */
export default function AuthLayout() {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="hidden flex-col border-r border-border bg-surface p-10 lg:flex xl:p-14">
        <a href={SITE_URL} aria-label="Highus — site" className="w-fit rounded-lg">
          <Brand />
        </a>

        <div className="my-auto max-w-lg py-10">
          <p className="text-sm font-medium text-primary-soft-foreground">Sua jornada começa aqui</p>
          <p className="mt-4 text-4xl font-semibold leading-[1.1] tracking-[-0.03em] text-foreground xl:text-5xl">
            Aprenda mais.
            <br />
            Evolua sempre.
          </p>
          <p className="mt-5 max-w-sm text-base leading-7 text-foreground/75">
            Organize seus estudos, pratique com questões e acompanhe sua evolução em um só lugar.
          </p>

          <figure className="mt-12 max-w-md rounded-xl border border-border bg-card p-5">
            <blockquote className="text-sm leading-6 text-foreground">
              “Antes eu acertava 29 questões de matemática no ENEM. Agora eu acerto 30!”
            </blockquote>
            <figcaption className="mt-3 text-xs font-medium text-muted-foreground">Hubert Ryan</figcaption>
          </figure>
        </div>

        <p className="text-xs text-foreground/75">© {new Date().getFullYear()} Highus</p>
      </aside>

      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10 lg:px-14">
        <header className="flex items-center justify-between gap-4">
          <a
            href={SITE_URL}
            className="-ml-2 inline-flex h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Início
          </a>

          <nav aria-label="Conta" className="flex gap-1 rounded-lg bg-surface p-1">
            {TABS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={{ pathname: to, search: window.location.search }}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors",
                    isActive ? "bg-card font-medium text-foreground" : "text-foreground/75 hover:text-foreground",
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <Brand className="mb-8 lg:hidden" />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
