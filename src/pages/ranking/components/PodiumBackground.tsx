/** Hexágono de lado 32, o mesmo formato das insígnias de nível. */
const WIDTH = 55.43;
const HEXAGON = "M27.71 0 55.43 16V48L27.71 64 0 48V16Z";

/** Hexágonos preenchidos, por coluna e linha da malha. Ficam só nas laterais, longe dos nomes. */
const FILLED = [
  [1, 1],
  [2, 4],
  [0, 5],
  [4, 0],
  [14, 0],
  [17, 2],
  [15, 3],
  [18, 5],
];

/** Fundo do pódio: malha de hexágonos que some no centro e uma luz atrás do 1º lugar. */
export default function PodiumBackground() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden text-primary">
      <svg
        width={1108}
        height={480}
        className="absolute top-0 left-1/2 -translate-x-1/2 mask-[radial-gradient(ellipse_55%_75%_at_50%_55%,transparent_35%,#000_100%)]"
      >
        <defs>
          <pattern id="podium-hexagons" width={WIDTH} height={96} patternUnits="userSpaceOnUse">
            <path d={`${HEXAGON}M27.71 64V96`} fill="none" stroke="currentColor" strokeOpacity={0.22} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#podium-hexagons)" />
        {FILLED.map(([column, row]) => (
          <path
            key={`${column}-${row}`}
            d={HEXAGON}
            transform={`translate(${(column + (row % 2) / 2) * WIDTH} ${row * 48})`}
            fill="currentColor"
            fillOpacity={0.1}
          />
        ))}
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(24rem_18rem_at_50%_35%,var(--card),transparent)] opacity-90 dark:bg-[radial-gradient(24rem_18rem_at_50%_35%,var(--primary),transparent)] dark:opacity-30" />
    </div>
  );
}
