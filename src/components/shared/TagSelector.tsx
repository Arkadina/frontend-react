import { disciplineConfig, tags } from "@/constants/disciplines";
import { cn } from "@/lib/utils";

type Tag = {
  value: string;
  label: string;
};

interface TagSelectorProps {
  value?: Tag | null;
  onChange: (tag: Tag) => void;
  className?: string;
}

export function TagSelector({ value, onChange, className }: TagSelectorProps) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {tags.map((tag) => {
        const discipline = disciplineConfig[tag.value];
        const Icon = discipline.icon;
        const selected = value?.value === tag.value;

        return (
          <button
            key={tag.value}
            type="button"
            onClick={() => onChange(tag)}
            className={cn(
              "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all",
              selected
                ? `${discipline.color} border-current`
                : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className={cn("h-3.5 w-3.5", selected ? "opacity-100" : "opacity-60")} />
            <span>{tag.label}</span>
          </button>
        );
      })}
    </div>
  );
}
