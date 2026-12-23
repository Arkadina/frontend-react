import { cn } from "@/lib/utils";

type SegmentedControlProps<T extends string> = {
  ariaLabel: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "default";
  className?: string;
};

/** Escolha única entre poucas opções, todas visíveis. */
export default function SegmentedControl<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  size = "default",
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1 [scrollbar-width:none]",
        size === "default" ? "h-10" : "h-8",
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "shrink-0 rounded-md font-medium transition-colors",
            size === "default" ? "px-3 text-sm" : "px-2.5 text-xs",
            value === option.value
              ? "bg-background text-foreground dark:bg-card"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
