import { Globe } from "lucide-react";

export default function PublicListsComingSoon() {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
        <Globe className="size-6" />
      </div>
      <p className="mt-4 text-base font-semibold text-foreground">Listas públicas estão chegando</p>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        Em breve você poderá explorar listas montadas por outros estudantes e praticar com elas.
      </p>
    </div>
  );
}
