import { Skeleton } from "@/components/ui/skeleton";

export function QuestionSkeleton() {
  return (
    <div className="mt-4 w-full overflow-hidden rounded-xl border border-border/50 bg-card">
      {/* Header */}
      <header className="overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {/* Question number */}
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />

            <div className="flex min-w-0 flex-1 items-center gap-3">
              {/* Question ID */}
              <Skeleton className="h-5 w-12 shrink-0 rounded-md" />

              {/* Breadcrumb */}
              <div className="flex min-w-0 items-center gap-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-3 rounded-full" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-3 rounded-full" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-8 w-8 rounded-full" />
            ))}
          </div>
        </div>

        {/* Metadata */}
        <div className="flex flex-wrap items-center gap-4 border-y border-border/50 bg-muted/30 px-5 py-2.5">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-3.5 w-16" />
        </div>
      </header>

      {/* Question Content */}
      <div className="mt-6 space-y-3 px-6">
        <Skeleton className="h-5 w-[95%]" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-[82%]" />
        <Skeleton className="h-5 w-[90%]" />
      </div>

      {/* Alternatives */}
      <div className="mt-8 flex flex-col gap-3 px-4">
        {[...Array(5)].map((_, index) => (
          <div key={index} className="flex items-center gap-3 rounded-xl border border-border/60 bg-background p-3">
            {/* Alternative letter */}
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />

            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-[90%]" />
              <Skeleton className="h-4 w-[70%]" />
            </div>

            {/* Action */}
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          </div>
        ))}
      </div>

      {/* Feedback Buttons */}
      <div className="mt-8 flex justify-end gap-3 px-4">
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-10 w-36 rounded-lg" />
      </div>

      {/* Footer */}
      <div className="mt-6 border-t border-border/50 bg-muted/30 px-4 py-3">
        <div className="flex flex-wrap justify-between gap-2">
          {[...Array(5)].map((_, index) => (
            <Skeleton key={index} className="h-8 w-28 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
