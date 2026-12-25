import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import HeaderMenu from "@/layouts/app/HeaderMenu";
import HeaderQuestionCounter from "@/layouts/app/header/HeaderQuestionCounter";
import HeaderSearchBox from "@/layouts/app/header/HeaderSearchBox";
import HeaderStreak from "@/layouts/app/header/HeaderStreak";
import HeaderXp from "@/layouts/app/header/HeaderXp";
import ThemeSwitcher from "@/layouts/app/header/ThemeSwitcher";
import UserPlanBadge from "@/layouts/app/header/UserPlanBadge";
import { useUserStore } from "@/providers/UserStoreProvider";

export default function Header() {
  const user = useUserStore((state) => state.user);

  return (
    // No celular a busca desce para uma segunda linha, para nada ficar espremido.
    <header className="sticky top-0 z-40 flex shrink-0 flex-wrap items-center gap-x-3 border-b border-border bg-background px-4 md:h-16 md:flex-nowrap md:px-6 print:hidden">
      <SidebarTrigger className="-ml-2 size-9 text-muted-foreground" aria-label="Abrir ou recolher menu" />

      <div className="order-last w-full pb-3 md:order-none md:w-auto md:min-w-0 md:flex-1 md:pb-0">
        <HeaderSearchBox />
      </div>

      <div className="ml-auto flex h-14 items-center gap-0.5 sm:gap-1 md:h-auto">
        {user?.role === "admin" && (
          <Button
            variant="ghost"
            size="icon"
            className="size-9 text-muted-foreground"
            aria-label="Painel administrativo"
            title="Painel administrativo"
            nativeButton={false}
            render={<Link to="/admin" />}
          >
            <ShieldCheck className="size-[18px]" strokeWidth={1.75} />
          </Button>
        )}
        <ThemeSwitcher />

        {user ? (
          <>
            <HeaderQuestionCounter />
            <HeaderStreak />
            <HeaderXp />
            <div className="mx-1 hidden lg:block">
              <UserPlanBadge plan={user.plan_type} size="sm" />
            </div>
            <HeaderMenu user={user} />
          </>
        ) : (
          <Skeleton className="ml-1 size-9 rounded-full" />
        )}
      </div>
    </header>
  );
}
