import { Link } from "react-router-dom";
import { History, Trophy } from "lucide-react";

import LevelBadge from "@/components/shared/LevelBadge";
import LevelProgress from "@/components/shared/LevelProgress";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useXp } from "@/hooks/user/useXp";
import { formatNumber } from "@/utils/format";
import { levelFor } from "@/utils/xp";

const LINK_CLASS =
  "flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors hover:bg-muted";

/** Nível no topo. Fica montado em todas as páginas do app, então é ele que mantém o XP atualizado. */
export default function HeaderXp() {
  const xp = useXp();
  if (!xp) return null;

  const level = levelFor(xp.total);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`Nível ${level}, ${formatNumber(xp.total)} XP`}
            className="hidden h-9 items-center rounded-xl px-1.5 transition-colors hover:bg-muted min-[420px]:flex"
          >
            <LevelBadge level={level} className="size-7" />
          </button>
        }
      />

      <PopoverContent align="end" sideOffset={8} className="w-80 rounded-xl p-0">
        <div className="p-5">
          <LevelProgress total={xp.total} />
        </div>
        <div className="flex items-center justify-between border-t border-border/60 px-5 py-4 text-sm">
          <span className="text-muted-foreground">Nesta semana</span>
          <span className="font-semibold tabular-nums">{formatNumber(xp.weekXp)} XP</span>
        </div>
        <div className="flex gap-1 border-t border-border/60 p-2">
          <Link to="/perfil?aba=xp" className={LINK_CLASS}>
            <History className="size-3.5" />
            Ver histórico
          </Link>
          <Link to="/ranking" className={LINK_CLASS}>
            <Trophy className="size-3.5" />
            Ver ranking
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
