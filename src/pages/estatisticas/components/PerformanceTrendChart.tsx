import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

export type TrendPoint = {
  /** Rótulo já formatado para o eixo. */
  label: string;
  /** Rótulo longo, para o tooltip. */
  fullLabel: string;
  correct: number;
  incorrect: number;
  /** null quando não houve questões no ponto. */
  accuracy: number | null;
};

const config = {
  correct: { label: "Corretas", color: "var(--success)" },
  incorrect: { label: "Incorretas", color: "var(--destructive)" },
  accuracy: { label: "Taxa de acerto", color: "var(--primary)" },
} satisfies ChartConfig;

const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" };

export function VolumeChart({ data }: { data: TrendPoint[] }) {
  return (
    <ChartContainer config={config} className="h-[300px] w-full">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="20%">
        <CartesianGrid
          vertical={false}
          stroke="color-mix(in oklch, var(--border) 50%, transparent)"
          strokeDasharray="4 4"
        />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10} minTickGap={24} tick={axisTick} />
        <YAxis axisLine={false} tickLine={false} width={36} allowDecimals={false} tick={axisTick} />
        <ChartTooltip
          cursor={{ fill: "color-mix(in oklch, var(--muted) 50%, transparent)" }}
          content={
            <ChartTooltipContent
              indicator="dot"
              className="min-w-[150px]"
              labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ""}
            />
          }
        />
        <Bar dataKey="correct" stackId="a" fill="var(--color-correct)" radius={[0, 0, 4, 4]} maxBarSize={32} />
        <Bar dataKey="incorrect" stackId="a" fill="var(--color-incorrect)" radius={[4, 4, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ChartContainer>
  );
}

export function AccuracyChart({ data }: { data: TrendPoint[] }) {
  return (
    <ChartContainer config={config} className="h-[300px] w-full">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid
          vertical={false}
          stroke="color-mix(in oklch, var(--border) 50%, transparent)"
          strokeDasharray="4 4"
        />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10} minTickGap={24} tick={axisTick} />
        <YAxis
          axisLine={false}
          tickLine={false}
          width={40}
          domain={[0, 100]}
          ticks={[0, 25, 50, 75, 100]}
          tickFormatter={(v) => `${v}%`}
          tick={axisTick}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--border)", strokeDasharray: "4 4" }}
          content={
            <ChartTooltipContent
              indicator="dot"
              className="min-w-[150px]"
              labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ""}
              formatter={(value) => (
                <span className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">Taxa de acerto</span>
                  <span className="font-semibold tabular-nums">{Math.round(Number(value))}%</span>
                </span>
              )}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="accuracy"
          stroke="var(--color-accuracy)"
          strokeWidth={2}
          fill="var(--color-accuracy)"
          fillOpacity={0.08}
          connectNulls
          dot={{ r: 2.5, fill: "var(--color-accuracy)", strokeWidth: 0 }}
          activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--background)" }}
        />
      </AreaChart>
    </ChartContainer>
  );
}
