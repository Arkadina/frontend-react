import type { ReactNode } from "react";
import { BadgeCheck, CalendarDays } from "lucide-react";

import DialogUpdateAvatar from "@/pages/perfil/components/DialogUpdateAvatar";
import DialogUpdateBanner from "@/pages/perfil/components/DialogUpdateBanner";
import { useUserStore } from "@/providers/UserStoreProvider";

export type ProfileMetric = { label: string; value: string };

type ProfileHeroProps = {
  metrics: ProfileMetric[];
  /** Botões à direita do nome. */
  actions?: ReactNode;
};

/** Capa, foto, nome e números da pessoa. Usado no início e no perfil. */
export default function ProfileHero({ metrics, actions }: ProfileHeroProps) {
  const user = useUserStore((state) => state.user);

  return (
    <section className="border-b border-border bg-background">
      <div className="group relative h-32 overflow-hidden bg-primary-soft sm:h-44">
        {user?.banner_url && <img src={user.banner_url} alt="" className="size-full object-cover" />}
        <div className="absolute right-4 top-4 transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100">
          <DialogUpdateBanner />
        </div>
      </div>

      <div className="page-container pb-5">
        <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end">
          <DialogUpdateAvatar />
          <div className="flex min-w-0 flex-1 flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                <span className="truncate">{user?.username || "Estudante"}</span>
                {user?.is_verified && (
                  <BadgeCheck className="size-5 shrink-0 text-primary" aria-label="Conta verificada" />
                )}
              </h1>
              {user?.created_at && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <CalendarDays className="size-4" />
                  Estuda no Highus desde {new Date(user.created_at).getFullYear()}
                </p>
              )}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-border pt-5 sm:flex sm:gap-12">
          {metrics.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
