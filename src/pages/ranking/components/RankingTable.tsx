import { ChevronDown, ChevronUp } from "lucide-react";

import LevelBadge from "@/components/shared/LevelBadge";
import { MedalIcon } from "@/components/shared/RankMedal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { RankingRow } from "@/pages/ranking/RankingPage";
import { formatNumber } from "@/utils/format";
import { LEVEL_TIERS, levelRing } from "@/utils/levels";
import { levelFor } from "@/utils/xp";

/** Mesmas colunas no cabeçalho e nas linhas. No celular saem insígnias e nível (que vai para baixo do nome). */
const GRID =
  "grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 md:grid-cols-[6.5rem_minmax(0,1fr)_10rem_4rem_8rem] md:gap-x-4 md:px-8";

/** Posições ganhas ou perdidas desde a atualização anterior. Sem mudança, não mostra nada. */
function Variation({ row }: { row: RankingRow }) {
  const change = row.previous_pos === null ? 0 : row.previous_pos - row.pos;
  if (change === 0) return null;

  const Icon = change > 0 ? ChevronUp : ChevronDown;
  return (
    <span
      title="Desde a atualização anterior"
      className={cn(
        "inline-flex items-center text-xs font-semibold tabular-nums",
        change > 0 ? "text-success" : "text-destructive",
      )}
    >
      <Icon className="size-3.5" strokeWidth={3} aria-hidden />
      <span className="sr-only">{change > 0 ? "Subiu" : "Caiu"}</span>
      {formatNumber(Math.abs(change))}
    </span>
  );
}

function Row({ row, goal }: { row: RankingRow; goal?: string | null }) {
  const level = levelFor(row.total_xp);
  // As três insígnias mais altas que a pessoa já ganhou.
  const badges = LEVEL_TIERS.filter((tier) => tier.from <= level).slice(-3);

  return (
    <div className={cn(GRID, "min-h-17 py-3")}>
      <div className="flex flex-col items-start md:flex-row md:items-center md:gap-2.5">
        {row.pos <= 3 ? (
          <MedalIcon position={row.pos} label={`${row.pos}º lugar`} className="size-7" />
        ) : (
          <span className="font-semibold tabular-nums text-muted-foreground">{formatNumber(row.pos)}</span>
        )}
        <Variation row={row} />
      </div>

      <div className="flex min-w-0 items-center gap-3.5 md:gap-4">
        <Avatar className="ml-1 size-10" style={levelRing(level)}>
          <AvatarImage src={row.avatar_url ?? undefined} alt="" />
          <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary-soft-foreground">
            {(row.username || "ES").slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {row.username || "Estudante"}
            {row.is_me && <span className="font-normal text-muted-foreground"> (você)</span>}
          </p>
          {goal ? (
            <p className="line-clamp-2 text-xs font-medium text-primary-soft-foreground">{goal}</p>
          ) : (
            <p className="text-xs text-muted-foreground md:hidden">Nível {level}</p>
          )}
        </div>
      </div>

      <div className="hidden items-center justify-center gap-4 md:flex">
        {badges.map((tier) => (
          <LevelBadge key={tier.from} level={tier.from} className="size-7" />
        ))}
      </div>
      <p className="hidden text-center font-medium tabular-nums md:block">{level}</p>
      <p className="text-right text-base font-bold tabular-nums md:text-lg">
        {formatNumber(row.score)}
        <span className="ml-1 text-xs font-medium text-muted-foreground">XP</span>
      </p>
    </div>
  );
}

/** O que falta para a pessoa subir: passar quem está logo acima ou entrar no Top. */
function goalFor(me: RankingRow, listed: RankingRow[], limit: number) {
  const target = listed.includes(me)
    ? listed.findLast((row) => row.score > me.score)
    : listed[listed.length - 1];
  if (!target) return "Você está na frente. Continue assim!";

  const missing = `${formatNumber(target.score - me.score + 1)} XP`;
  return listed.includes(me)
    ? `Faltam ${missing} para passar ${target.username || "quem está acima"}`
    : `Faltam ${missing} para entrar no Top ${limit}`;
}

/** Sua posição em destaque e, abaixo, do 4º em diante (os três primeiros estão no pódio). */
export default function RankingTable({ rows, limit }: { rows: RankingRow[]; limit: number }) {
  const me = rows.find((row) => row.is_me);
  const listed = rows.slice(0, limit);
  const others = listed.slice(3);

  return (
    <>
      <div className="px-2 pb-2 md:px-3">
        <div className="rounded-2xl bg-primary-soft [&>div]:md:px-5">
          {me ? (
            <Row row={me} goal={goalFor(me, listed, limit)} />
          ) : (
            <p className="px-6 py-6 text-center text-sm font-medium text-primary-soft-foreground">
              Você ainda não está neste ranking. Ganhe XP para entrar na próxima atualização.
            </p>
          )}
        </div>
      </div>

      {others.length > 0 && (
        <>
          <div className={cn(GRID, "hidden pt-3 pb-1 text-xs font-medium text-muted-foreground md:grid")} aria-hidden>
            <span>Posição</span>
            <span>Aluno</span>
            <span className="text-center">Insígnias</span>
            <span className="text-center">Nível</span>
            <span className="text-right">Experiência</span>
          </div>
          <ol start={4} className="divide-y divide-border/60 pb-2">
            {others.map((row) => (
              <li key={row.user_id} className={cn("transition-colors hover:bg-muted/50", row.is_me && "bg-primary-soft/60")}>
                <Row row={row} />
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
