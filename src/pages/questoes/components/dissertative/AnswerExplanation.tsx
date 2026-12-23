import { CheckCircle2 } from "lucide-react";

type AnswerExplanationProps = {
  content: string;
};

type AnswerSection = {
  marker: string;
  content: string;
};

function parseAnswerSections(content: string): AnswerSection[] | null {
  const normalized = content.trim().replace(/\s+/g, " ");

  /*
   * Detecta:
   * a. texto
   * a) texto
   * b. texto
   * 1. texto
   * 1) texto
   *
   * Também funciona quando estão na mesma linha:
   *
   * a. Uracila. b. Porque o RNA...
   */
  const markerRegex = /(?:^|\s)((?:[a-zA-Z]|[0-9]+)[.)])(?=\s)/g;

  const matches: RegExpExecArray[] = [];
  let match: RegExpExecArray | null;

  while ((match = markerRegex.exec(normalized)) !== null) {
    matches.push(match);
  }

  if (matches.length === 0) {
    return null;
  }

  return matches.map((match, index) => {
    const start = match.index + match[0].length;
    const end = index + 1 < matches.length ? matches[index + 1].index : normalized.length;

    return {
      marker: match[1],
      content: normalized.slice(start, end).trim(),
    };
  });
}

function AnswerSectionContent({ content }: { content: string }) {
  const lines = content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const title = lines.length > 1 ? lines[0] : null;
  const description = lines.length > 1 ? lines.slice(1).join(" ") : lines[0];

  return (
    <div className="min-w-0 flex-1">
      {title && <p className="mb-1 text-[13px] font-semibold text-muted-foreground">{title}</p>}
      <p className="text-sm leading-7 text-foreground/90 sm:text-[15px]">{description}</p>
    </div>
  );
}

export function AnswerExplanation({ content }: AnswerExplanationProps) {
  const sections = parseAnswerSections(content);

  if (!sections) {
    return (
      <div className="rounded-xl border border-success/20 bg-card p-4 text-card-foreground sm:p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-4 w-4" strokeWidth={2.5} />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Gabarito oficial</p>
            <p className="mt-0.5 text-xs text-success">Resolução esperada pela banca</p>
            <p className="mt-4 text-sm leading-7 text-foreground/90 sm:text-[15px]">{content}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-success/20 bg-card text-card-foreground">
      <div className="flex items-center gap-3 border-b border-success/15 bg-success/5 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-4 w-4" strokeWidth={2.5} />
        </div>

        <div>
          <p className="text-sm font-semibold text-success">Gabarito oficial</p>
          <p className="mt-0.5 text-xs text-success/80">Resolução esperada pela banca</p>
        </div>
      </div>

      <div className="divide-y divide-border/60">
        {sections.map((section, index) => (
          <div key={`${section.marker}-${index}`} className="flex gap-3 px-4 py-4 sm:gap-4 sm:px-5 sm:py-5">
            <div className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg bg-success/10 px-2 text-xs font-semibold text-success">
              {section.marker}
            </div>

            <AnswerSectionContent content={section.content} />
          </div>
        ))}
      </div>
    </div>
  );
}
