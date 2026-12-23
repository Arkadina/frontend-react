import PageHeader from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";

export function EssaysSkeleton({ isAdmin }: { isAdmin: boolean }) {
  return (
    <main aria-busy="true" aria-label="Carregando redações" className="w-full pb-12">
      <PageHeader
        breadcrumb={[{ label: "Redações" }]}
        title="Redações"
        description="Escolha um tema, escreva seu texto e receba a correção por competência."
        actions={isAdmin && <Skeleton className="h-10 w-36 rounded-lg" />}
      />
      <div className="page-container flex flex-col gap-6">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-11 rounded-lg" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-52 rounded-xl" />
          ))}
        </div>
      </div>
    </main>
  );
}
