import LevelBadge from "@/components/shared/LevelBadge";
import { cn } from "@/lib/utils";
import { LEVEL_TIERS } from "@/utils/levels";

/** Todas as insígnias, em ordem. As que a pessoa ainda não alcançou ficam apagadas. */
export default function LevelTiers({ level }: { level: number }) {
  return (
    <ol className="grid grid-cols-7 gap-x-1 gap-y-4">
      {LEVEL_TIERS.map((tier) => {
        const reached = level >= tier.from;
        return (
          <li key={tier.from} title={reached ? "Alcançada" : `Alcance o nível ${tier.from}`}>
            {/* 68%: sobra espaço para as asas, que passam do hexágono. */}
            <LevelBadge
              level={tier.from}
              className={cn("mx-auto size-[68%] max-w-12", !reached && "opacity-30 grayscale")}
            />
            {!reached && <span className="sr-only">Ainda não alcançada</span>}
          </li>
        );
      })}
    </ol>
  );
}
