import { Loader2 } from "lucide-react";

export default function PageLoader() {
  return (
    <div role="status" className="flex min-h-[50vh] w-full items-center justify-center text-muted-foreground">
      <Loader2 className="size-5 animate-spin" />
      <span className="sr-only">Carregando</span>
    </div>
  );
}
