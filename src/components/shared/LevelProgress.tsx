import LevelBadge from "@/components/shared/LevelBadge";
import { formatNumber } from "@/utils/format";
import { levelColor } from "@/utils/levels";
import { levelProgress } from "@/utils/xp";

/** Nível atual e barra até o próximo. */
export default function LevelProgress({ total }: { total: number }) {
  const { level, current, needed, remaining, percent } = levelProgress(total);

  return (
    <div>
      <div className="flex items-center gap-5 pl-3">
        <LevelBadge level={level} className="size-14" />
        <div>
          <p className="text-lg font-semibold">Nível {level}</p>
          <p className="text-sm tabular-nums text-muted-foreground">{formatNumber(total)} XP no total</p>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`Progresso até o nível ${level + 1}`}
        aria-valuemin={0}
        aria-valuemax={needed}
        aria-valuenow={current}
        className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${percent}%`, backgroundColor: levelColor(level) }}
        />
      </div>
      <div className="mt-2 flex justify-between gap-3 text-xs tabular-nums text-muted-foreground">
        <span>
          {formatNumber(current)} / {formatNumber(needed)} XP
        </span>
        <span>
          Faltam {formatNumber(remaining)} para o nível {level + 1}
        </span>
      </div>
    </div>
  );
}
