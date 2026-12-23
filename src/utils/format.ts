export const formatNumber = (value: number) => value.toLocaleString("pt-BR");

/** 1 → "1 dia"; 3 → "3 dias". */
export const plural = (count: number, one: string, many: string) =>
  `${formatNumber(count)} ${count === 1 ? one : many}`;
