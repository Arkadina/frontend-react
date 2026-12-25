import type { CSSProperties } from "react";

export type LevelTier = {
  /** Primeiro nível da faixa. */
  from: number;
  color: string;
  /** Tom escuro, na base da insígnia. */
  shade: string;
  /** Cor do círculo do avatar e da barra, quando `color` não serve para isso. */
  accent?: string;
  /** Contorno interno. */
  outline?: boolean;
  wings?: boolean;
};

/**
 * Faixas de nível. A cor muda a cada uma; o desenho ganha contorno no 10, asas no 100 e dourado no 300.
 */
export const LEVEL_TIERS: readonly LevelTier[] = [
  { from: 1, color: "#5b7192", shade: "#3f5373" },
  { from: 10, color: "#1b8077", shade: "#125a53", outline: true },
  { from: 25, color: "#2f68e8", shade: "#1d48b0", outline: true },
  { from: 50, color: "#7450d3", shade: "#5335a3", outline: true },
  { from: 75, color: "#a63cbd", shade: "#7a2690", outline: true },
  { from: 100, color: "#c84a78", shade: "#97305a", outline: true, wings: true },
  { from: 125, color: "#c93a34", shade: "#962420", outline: true, wings: true },
  { from: 150, color: "#c4560f", shade: "#8f3c08", outline: true, wings: true },
  { from: 175, color: "#4f7f16", shade: "#37590e", outline: true, wings: true },
  { from: 200, color: "#a3670f", shade: "#74480a", outline: true, wings: true },
  { from: 225, color: "#0c7c9e", shade: "#075870", outline: true, wings: true },
  { from: 250, color: "#4a3fd0", shade: "#322a98", outline: true, wings: true },
  { from: 275, color: "#a3154a", shade: "#740c33", outline: true, wings: true },
  // Preto com detalhes dourados; o círculo é dourado para aparecer também no tema escuro.
  { from: 300, color: "#232a3b", shade: "#0d1220", accent: "#d99a1c", outline: true, wings: true },
];

export const tierFor = (level: number) => LEVEL_TIERS.findLast((tier) => level >= tier.from) ?? LEVEL_TIERS[0];

export const levelColor = (level: number) => {
  const { accent, color } = tierFor(level);
  return accent ?? color;
};

/** Círculo na cor do nível em volta de um avatar, com um respiro entre os dois. */
export const levelRing = (level: number, width = 2, gap = 2): CSSProperties => ({
  boxShadow: `0 0 0 ${gap}px var(--background), 0 0 0 ${gap + width}px ${levelColor(level)}`,
});
