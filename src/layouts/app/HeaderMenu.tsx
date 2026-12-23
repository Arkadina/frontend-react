import { Link, useNavigate } from "react-router-dom";
import { BadgeCheck, ChevronDown, CreditCard, LogOut, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePlansDialog } from "@/stores/plansDialog";
import type { User } from "@/types";
import { createClient } from "@/utils/supabase/client";

const ITEM_CLASS = "h-10 cursor-pointer gap-2.5 px-2.5";

export default function HeaderMenu({ user }: { user: User }) {
  const navigate = useNavigate();
  const initials = user.username?.slice(0, 2).toUpperCase() || "US";

  async function handleLogout() {
    const { error } = await createClient().auth.signOut();
    if (error) {
      toast.error("Não foi possível sair da conta. Tente novamente.");
      return;
    }
    navigate("/login", { replace: true });
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label="Menu da conta"
        className="group flex h-10 cursor-pointer items-center gap-2 rounded-lg px-1.5 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted"
      >
        <Avatar className="size-8">
          <AvatarImage src={user.avatar_url} alt="" />
          <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary-soft-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <span className="hidden max-w-28 truncate text-sm font-medium xl:block">{user.username}</span>
        <ChevronDown className="hidden size-4 text-muted-foreground transition-transform group-data-popup-open:rotate-180 sm:block" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-64 p-1.5">
        <div className="flex items-center gap-3 px-2.5 py-2">
          <Avatar className="size-10">
            <AvatarImage src={user.avatar_url} alt="" />
            <AvatarFallback className="bg-primary-soft text-sm font-semibold text-primary-soft-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-sm font-semibold">
              <span className="truncate">{user.username}</span>
              {user.is_verified && (
                <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Conta verificada" />
              )}
            </p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <DropdownMenuSeparator className="my-1.5" />

        <DropdownMenuItem className={ITEM_CLASS} render={<Link to="/perfil" />}>
          <UserIcon />
          Meu perfil
        </DropdownMenuItem>
        <DropdownMenuItem className={ITEM_CLASS} onClick={() => usePlansDialog.getState().openPlans("overview")}>
          <CreditCard />
          Assinatura
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1.5" />

        <DropdownMenuItem variant="destructive" className={ITEM_CLASS} onClick={handleLogout}>
          <LogOut />
          Sair da conta
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
