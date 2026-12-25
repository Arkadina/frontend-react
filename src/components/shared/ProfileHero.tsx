import type { ReactNode } from "react";
import { BadgeCheck, CalendarDays, type LucideIcon } from "lucide-react";

import RankMedal from "@/components/shared/RankMedal";
import DialogUpdateAvatar from "@/pages/perfil/components/DialogUpdateAvatar";
import DialogUpdateBanner from "@/pages/perfil/components/DialogUpdateBanner";
import { useXp } from "@/hooks/user/useXp";
import { useUserStore } from "@/providers/UserStoreProvider";
import { cn } from "@/lib/utils";
import { levelFor } from "@/utils/xp";

export type ProfileMetric = { label: string; value: string; icon: LucideIcon; iconClassName: string };

type ProfileHeroProps = {
  metrics: ProfileMetric[];
  /** Botões sobre a capa. */
  actions?: ReactNode;
};

/** Capa, foto, nome e números da pessoa. Usado no início e no perfil. */
export default function ProfileHero({ metrics, actions }: ProfileHeroProps) {
  const user = useUserStore((state) => state.user);
  const xp = useXp();

  return (
    <section className="border-b border-border bg-background">
      <div className="group relative h-48 overflow-hidden bg-primary-soft sm:h-64">
        {user?.banner_url ? (
          <img src={user.banner_url} alt="" className="size-full object-cover" />
        ) : (
          <div className="size-full bg-[radial-gradient(circle_at_15%_20%,color-mix(in_oklab,var(--primary)_70%,transparent),transparent_45%),linear-gradient(115deg,#17181c,#34384a_52%,#f97358)]" />
        )}

        <div className="absolute right-4 top-4 transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100">
          <DialogUpdateBanner />
        </div>
        {actions && (
          <div className="absolute left-4 top-4 flex items-center gap-2 sm:bottom-4 sm:left-auto sm:right-4 sm:top-auto">
            {actions}
          </div>
        )}
      </div>

      <div className="page-container pb-8">
        <div className="-mt-16 flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-5">
          <DialogUpdateAvatar />
          <div className="flex w-full min-w-0 flex-1 flex-col items-center gap-6 text-center sm:items-start sm:pt-20 sm:text-left xl:min-h-42 xl:flex-row xl:items-end xl:justify-between xl:gap-8">
            <div className="min-w-0 max-w-full space-y-1 xl:self-start">
              <div className="flex items-center justify-center gap-2 sm:justify-start">
                <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
                  {user?.username || "Estudante"}
                </h1>
                {user?.is_verified && (
                  <BadgeCheck
                    className="size-6 shrink-0 fill-blue-500/10 text-blue-500"
                    role="img"
                    aria-label="Conta verificada"
                  />
                )}
                <RankMedal userId={user?.id} className="size-7" />
              </div>
              <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground sm:justify-start">
                <span>Estudante{xp && ` · Nível ${levelFor(xp.total)}`}</span>
                {user?.created_at && (
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-4" />
                    Entrou em {new Date(user.created_at).getFullYear()}
                  </span>
                )}
              </p>
            </div>

            <dl className="grid shrink-0 grid-cols-2 gap-x-8 gap-y-4 text-left md:grid-cols-4 xl:flex xl:gap-x-8">
              {metrics.map(({ label, value, icon: Icon, iconClassName }) => (
                <div key={label} className="flex items-center gap-3">
                  <Icon className={cn("size-6 shrink-0", iconClassName)} strokeWidth={1.75} aria-hidden />
                  <div className="flex flex-col-reverse">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-lg font-bold leading-6 tabular-nums">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
