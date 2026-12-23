import { cn } from "@/lib/utils";

export function ExamQuestionsInputDissertative({ value, setValue }: any) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-card transition-all duration-200",
        "border-border focus-within:ring-2 focus-within:ring-primary/10 mt-4",
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-foreground">Sua resposta</p>
        </div>
      </div>

      {/* Textarea */}
      <textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Digite sua resposta aqui..."
        className={cn(
          "min-h-[80px] h-full w-full resize-none border-0 bg-transparent",
          "px-4 py-3 text-[15px] leading-7 text-foreground/85",
          "outline-none placeholder:text-muted-foreground/50",
          "disabled:cursor-default disabled:opacity-100",
          "[field-sizing:content]",
        )}
      />
    </div>
  );
}
