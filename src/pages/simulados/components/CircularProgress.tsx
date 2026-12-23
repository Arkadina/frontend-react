import { cn } from "@/lib/utils";

type Props = {
  value: number;
  size?: number;
  strokeWidth?: number;
};

export function CircularProgress({ value, size = 56, strokeWidth = 6 }: Props) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(value, 100) / 100) * circumference;

  const color = value >= 80 ? "text-primary" : "text-success";

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          stroke="currentColor"
          className="text-muted"
          fill="transparent"
          strokeWidth={strokeWidth}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />

        <circle
          stroke="currentColor"
          className={color}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
      </svg>

      <div className={cn("absolute inset-0 flex items-center justify-center text-sm font-semibold", color)}>
        {Math.round(value)}%
      </div>
    </div>
  );
}
