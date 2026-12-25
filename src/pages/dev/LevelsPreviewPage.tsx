import { useState } from "react";
import { Play } from "lucide-react";

import LevelAvatar from "@/components/shared/LevelAvatar";
import LevelBadge from "@/components/shared/LevelBadge";
import LevelProgress from "@/components/shared/LevelProgress";
import LevelTiers from "@/components/shared/LevelTiers";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUserStore } from "@/providers/UserStoreProvider";
import { useLevelUp } from "@/stores/levelUp";
import { LEVEL_TIERS } from "@/utils/levels";
import { xpForLevel } from "@/utils/xp";

const MAX_LEVEL = 350;
const CARD = "rounded-xl border border-border bg-card p-5";

/** Só existe em desenvolvimento (/dev/niveis): testa insígnias, círculos e animação sem mexer no XP de ninguém. */
export default function LevelsPreviewPage() {
  const user = useUserStore((state) => state.user);
  const celebrate = useLevelUp((state) => state.celebrate);
  const [level, setLevel] = useState(24);

  const nextTier = LEVEL_TIERS.find((tier) => tier.from > level) ?? LEVEL_TIERS[LEVEL_TIERS.length - 1];

  const change = (value: number) => setLevel(Math.min(MAX_LEVEL, Math.max(1, Math.round(value) || 1)));

  return (
    <div className="w-full pb-12">
      <PageHeader breadcrumb={[{ label: "Teste de níveis" }]} title="Teste de níveis" />
      <div className="page-container space-y-6">
        <section className={CARD}>
          <h2 className="mb-5 text-base font-semibold">Todas as insígnias</h2>
          <LevelTiers level={MAX_LEVEL} />
        </section>

        <section className={`${CARD} flex flex-wrap items-center gap-4`}>
          <label htmlFor="level" className="text-sm font-medium">
            Nível
          </label>
          <input
            type="range"
            aria-label="Nível"
            min={1}
            max={MAX_LEVEL}
            value={level}
            onChange={(event) => change(event.target.valueAsNumber)}
            className="min-w-40 flex-1 accent-primary"
          />
          <Input
            id="level"
            type="number"
            min={1}
            max={MAX_LEVEL}
            value={level}
            onChange={(event) => change(event.target.valueAsNumber)}
            className="w-24"
          />
          <Button onClick={() => celebrate(nextTier.from - 1, nextTier.from)}>
            <Play className="size-4" />
            Subir para o {nextTier.from}
          </Button>
          <div className="flex w-full flex-wrap gap-2">
            {LEVEL_TIERS.map((tier) => (
              <Button key={tier.from} variant="outline" size="sm" onClick={() => change(tier.from)}>
                {tier.from}
              </Button>
            ))}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className={CARD}>
            <h2 className="mb-6 text-base font-semibold">Avatar e insígnia por tamanho</h2>
            <div className="flex flex-wrap items-center gap-8">
              {["size-8", "size-12", "size-20", "size-32"].map((size, index) => (
                <LevelAvatar
                  key={size}
                  level={level}
                  src={user?.avatar_url}
                  initials={user?.username?.charAt(0).toUpperCase() ?? "E"}
                  ring={index < 2 ? 2 : 4}
                  className={size}
                />
              ))}
            </div>
            <div className="mt-14 flex flex-wrap items-center gap-10 pl-3">
              {["size-7", "size-10", "size-16", "size-24"].map((size) => (
                <LevelBadge key={size} level={level} className={size} />
              ))}
            </div>
          </section>

          <section className={CARD}>
            <h2 className="mb-6 text-base font-semibold">No perfil</h2>
            <LevelProgress total={xpForLevel(level) + 120} />
            <div className="mt-6 border-t border-border pt-5">
              <LevelTiers level={level} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
