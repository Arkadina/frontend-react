import LevelBadge from "@/components/shared/LevelBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { levelRing } from "@/utils/levels";

type LevelAvatarProps = {
  /** null enquanto o XP carrega: mostra só a foto. */
  level: number | null;
  src?: string | null;
  initials: string;
  /** Espessura do círculo e do respiro, em px. */
  ring?: number;
  /** Tamanho do avatar (size-12, size-20...). A insígnia acompanha. */
  className?: string;
};

/** Foto com o círculo na cor do nível e a insígnia no canto. */
export default function LevelAvatar({ level, src, initials, ring = 2, className }: LevelAvatarProps) {
  return (
    <span className={cn("relative inline-flex size-12 shrink-0", className)}>
      <Avatar className="size-full" style={level ? levelRing(level, ring, ring) : undefined}>
        <AvatarImage src={src ?? undefined} alt="" />
        <AvatarFallback className="bg-primary-soft font-semibold text-primary-soft-foreground">{initials}</AvatarFallback>
      </Avatar>
      {level && (
        <LevelBadge
          level={level}
          simple
          className="absolute -right-[2%] -bottom-[2%] size-[30%] min-h-5 min-w-5"
        />
      )}
    </span>
  );
}
