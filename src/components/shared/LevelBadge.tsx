import { cn } from "@/lib/utils";
import { tierFor, type LevelTier } from "@/utils/levels";

type LevelBadgeProps = {
  level: number;
  /** Só o hexágono e o número, com um recorte em volta, para usar em cima de uma foto. */
  simple?: boolean;
  className?: string;
};

const GOLD = "#f5b92e";
const GOLD_SHADE = "#b97a0c";

/** Asa esquerda: três penas. A direita é o espelho. */
const FEATHERS = ["M10 26C-4 24-14 16-20 8-20 28-10 42 10 46Z", "M10 40C-2 39-10 34-16 28-15 44-6 56 10 58Z"];
const LOW_FEATHER = "M10 54C2 54-5 51-10 46-8 60 0 69 12 70Z";

/**
 * Insígnia hexagonal com o número do nível. A cor e os detalhes vêm da faixa (LEVEL_TIERS).
 * O tamanho vem do className e vale para o hexágono: as asas passam um pouco para fora.
 */
export default function LevelBadge({ level, simple = false, className }: LevelBadgeProps) {
  const tier = tierFor(level);
  const { color, shade, accent } = tier;
  const { outline, wings }: Partial<LevelTier> = simple ? {} : tier;
  const digits = String(level).length;

  return (
    <svg
      viewBox="0 0 84 94"
      role="img"
      aria-label={`Nível ${level}`}
      className={cn("size-10 shrink-0 overflow-visible", className)}
    >
      {wings &&
        ["", "translate(84 0) scale(-1 1)"].map((transform) => (
          <g key={transform} transform={transform} strokeWidth={2} strokeLinejoin="round">
            <path d={LOW_FEATHER} fill={accent ? GOLD_SHADE : shade} stroke={accent ? GOLD_SHADE : shade} />
            <path d={FEATHERS[1]} fill={accent ?? color} stroke={accent ? GOLD_SHADE : shade} />
            <path d={FEATHERS[0]} fill={accent ? GOLD : color} stroke={accent ? GOLD_SHADE : shade} />
          </g>
        ))}

      {/* Recorte: separa a insígnia do círculo do avatar, que tem a mesma cor. */}
      {simple && (
        <path
          d="M42 8 77 27V67L42 86 7 67V27Z"
          fill="var(--background)"
          stroke="var(--background)"
          strokeWidth={30}
          strokeLinejoin="round"
        />
      )}
      {/* O contorno da mesma cor, com junção redonda, arredonda os cantos. */}
      <g strokeWidth={14} strokeLinejoin="round">
        <path d="M42 8 77 27V67L42 86 7 67V27Z" fill={shade} stroke={shade} />
        <path d="M42 8 77 27V54L42 73 7 54V27Z" fill={color} stroke={color} />
      </g>
      {outline && (
        <path
          d="M42 8 77 27V54L42 73 7 54V27Z"
          fill="none"
          stroke={accent ? GOLD : "#fff"}
          strokeOpacity={accent ? 1 : 0.4}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      )}

      <text
        x={42}
        y={42}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#fff"
        fontWeight={700}
        fontSize={digits >= 4 ? 22 : digits === 3 ? 28 : 36}
      >
        {level}
      </text>
    </svg>
  );
}
