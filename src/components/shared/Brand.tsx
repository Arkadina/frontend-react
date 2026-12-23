import Logo from "@/assets/Logo";
import LogoMark from "@/assets/LogoMark";
import { cn } from "@/lib/utils";

/** Logotipo. No tema escuro usa o símbolo + nome em texto, porque o desenho do logotipo tem letras escuras. */
export default function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      <LogoMark className="h-8 w-24 dark:hidden" aria-label="Highus" />
      <span className="hidden items-center gap-2 dark:inline-flex">
        <Logo className="h-8 w-6" aria-hidden />
        <span className="text-lg font-semibold tracking-tight text-foreground">Highus</span>
      </span>
    </span>
  );
}
