import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, MessageSquare } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

const initials = (name: string | null | undefined) => (name?.trim() || "US").slice(0, 2).toUpperCase();

/** Card de perfil público de um usuário, aberto ao clicar no avatar ou no nome. */
export default function UserProfilePopover({ userId, children }: { userId: string | null; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const currentUserId = useUserStore((state) => state.user?.id);

  const { data, isLoading } = useQuery({
    queryKey: ["user-profile-card", userId],
    enabled: open && !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const supabase = createClient();
      const [profile, comments] = await Promise.all([
        supabase
          .from("users")
          .select("id, username, avatar_url, banner_url, description, created_at")
          .eq("id", userId!)
          .maybeSingle(),
        supabase
          .from("questions_comments")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId!)
          .eq("is_deleted", false),
      ]);
      if (profile.error) throw profile.error;
      return { profile: profile.data, comments: comments.count ?? 0 };
    },
  });

  if (!userId) return <>{children}</>;

  const profile = data?.profile;
  const name = profile?.username || "Usuário";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="rounded-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {children}
          </button>
        }
      />
      <PopoverContent align="start" sideOffset={8} className="w-72 overflow-hidden rounded-xl p-0">
        {/* Banner */}
        <div className="h-16 bg-muted">
          {profile?.banner_url ? (
            <img src={profile.banner_url} alt="" className="size-full object-cover" />
          ) : (
            // Mesmo fundo padrão da página de perfil.
            !isLoading && <div className="size-full bg-primary-soft" />
          )}
        </div>

        <div className="px-4 pb-4">
          <Avatar className="-mt-8 size-16 border-4 border-popover">
            <AvatarImage src={profile?.avatar_url ?? undefined} alt={name} />
            <AvatarFallback className="bg-primary-soft text-sm font-semibold text-primary-soft-foreground">
              {initials(profile?.username)}
            </AvatarFallback>
          </Avatar>

          {isLoading ? (
            <div className="mt-3 space-y-2">
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              <div className="h-3 w-48 animate-pulse rounded bg-muted" />
            </div>
          ) : (
            <>
              <p className="mt-2 flex items-center gap-2 text-base font-semibold">
                {name}
                {userId === currentUserId && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    Você
                  </span>
                )}
              </p>
              {profile?.description ? (
                <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{profile.description}</p>
              ) : (
                <p className="mt-1 text-sm italic text-muted-foreground/70">Sem descrição.</p>
              )}

              <div className="mt-4 flex items-center gap-4 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="size-3.5" />
                  <span className="font-semibold text-foreground tabular-nums">{data?.comments ?? 0}</span>
                  {data?.comments === 1 ? "comentário" : "comentários"}
                </span>
                {profile?.created_at && (
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-3.5" />
                    Desde{" "}
                    {new Date(profile.created_at).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
