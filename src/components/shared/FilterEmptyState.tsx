import { Search } from "lucide-react";

export default function FilterEmptyState({ message }: { message: string }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-10 text-center">
      <Search className="size-5 text-muted-foreground" />
      <p className="mt-3 text-sm font-semibold">Nenhum resultado encontrado</p>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
