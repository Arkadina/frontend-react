import { useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpen, LoaderCircle, PenLine, ScrollText, Sparkles } from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { Essay } from "@/types/essay";
import { isImageURL } from "@/utils/isImageURL";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

function renderMotivatorText(text: string): ReactNode[] {
  return text.split(/(<title>[\s\S]*?<\/title>|<ref>[\s\S]*?<\/ref>)/gi).map((part, index) => {
    const titleMatch = part.match(/^<title>([\s\S]*?)<\/title>$/i);
    if (titleMatch) {
      return (
        <span key={index} className="block text-center font-semibold">
          {titleMatch[1]}
        </span>
      );
    }

    const refMatch = part.match(/^<ref>([\s\S]*?)<\/ref>$/i);
    if (refMatch) {
      return (
        <span key={index} className="text-xs text-muted-foreground">
          {refMatch[1]}
        </span>
      );
    }

    return <span key={index}>{part}</span>;
  });
}

type Props = {
  essay: Essay | undefined;
  previousEssay?: Essay;
  nextEssay?: Essay;
  onClose: () => void;
  onSelect?: (id: string) => void;
  onStartEssay?: () => void;
  isStartingEssay?: boolean;
  hasPreviousEssay?: boolean;
  open: boolean;
};

export default function EssayReader({
  essay,
  previousEssay,
  nextEssay,
  onClose,
  onSelect,
  onStartEssay,
  isStartingEssay = false,
  hasPreviousEssay = false,
  open,
}: Props) {
  const readingRef = useRef<HTMLDivElement>(null);

  if (!essay) {
    return;
  }

  // Agrupa cada imagem ao texto motivador imediatamente anterior para que sejam lidos juntos.
  const textBlocks: { text: string; images: string[] }[] = [];

  for (const item of essay.texts) {
    if (isImageURL(item)) {
      const lastBlock = textBlocks[textBlocks.length - 1];

      if (lastBlock) {
        lastBlock.images.push(item);
      } else {
        textBlocks.push({ text: "", images: [item] });
      }
    } else {
      textBlocks.push({ text: item, images: [] });
    }
  }

  return (
    <Sheet open={open} onOpenChange={(open) => !open && onClose()}>
      {/* A largura precisa do mesmo prefixo do SheetContent, senão vale a padrão (384px). */}
      <SheetContent
        side="right"
        // Sem isto o foco vai para "Próxima", no fim, e o painel abre já rolado.
        initialFocus={readingRef}
        className="gap-0 overflow-hidden bg-card p-0 data-[side=right]:w-full data-[side=right]:sm:w-[92vw] data-[side=right]:sm:max-w-3xl"
      >
        <div className="flex h-14 shrink-0 items-center border-b border-border pr-14 pl-5 sm:pl-10">
          <p className="truncate text-sm font-medium text-muted-foreground">
            <span className="font-semibold text-foreground">
              {essay.institution} {essay.year}
            </span>
            {" · "}
            {essay.type || "Dissertativo-argumentativo"}
          </p>
        </div>

        {/* A key volta a leitura para o começo ao trocar de tema. */}
        <div key={essay.id} ref={readingRef} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto outline-none">
          <div className="px-5 py-7 sm:px-10 sm:py-10">
            <SheetHeader className="gap-5 p-0">
              <SheetTitle className="text-xl leading-snug font-bold tracking-tight text-balance sm:text-2xl sm:leading-snug">
                {essay.title}
              </SheetTitle>
              <div className="rounded-2xl bg-primary-soft p-5 sm:p-6">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-primary-soft-foreground">
                  <ScrollText className="size-4" aria-hidden />
                  Proposta
                </h3>
                <SheetDescription className="mt-2 text-sm leading-6 whitespace-pre-line text-foreground/85">
                  {essay.description}
                </SheetDescription>
              </div>
            </SheetHeader>

            <div className="mt-8">
              <h3 className="flex items-center gap-2.5 text-base font-semibold">
                <BookOpen className="size-4.5 text-primary" aria-hidden />
                Textos motivadores
                <span className="text-sm font-normal text-muted-foreground tabular-nums">{textBlocks.length}</span>
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">Leia todos antes de escolher o seu ponto de vista.</p>

              <div className="mt-7 space-y-8 *:not-first:border-t *:not-first:border-border *:not-first:pt-8">
                {textBlocks.map((block, index) => {
                  const label = `Texto ${ROMAN[index] ?? index + 1}`;

                  return (
                    <section key={`texto-${index}`} aria-labelledby={`texto-${index}`}>
                      <h4
                        id={`texto-${index}`}
                        className="inline-flex rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary-soft-foreground"
                      >
                        {label}
                      </h4>
                      {block.text && (
                        <p className="mt-3 text-sm leading-6 whitespace-pre-line text-foreground/85 sm:text-[15px] sm:leading-7">
                          {renderMotivatorText(block.text)}
                        </p>
                      )}
                      {block.images.length > 0 && (
                        <div className="mt-4 space-y-3">
                          {block.images.map((url) => (
                            <img
                              key={url}
                              src={url}
                              alt={`Imagem do ${label.toLowerCase()}`}
                              className="mx-auto max-h-[640px] max-w-full rounded-xl border border-border bg-white object-contain"
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            </div>

            <p className="mt-10 flex items-start gap-2.5 border-t border-border pt-6 text-sm leading-6 text-muted-foreground">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Os textos são ponto de partida, não resposta pronta: construa argumentos próprios e relacione as
                perspectivas apresentadas.
              </span>
            </p>

            {onSelect && (previousEssay || nextEssay) && (
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {previousEssay ? (
                  <button
                    type="button"
                    onClick={() => onSelect(previousEssay.id)}
                    className="group flex min-w-0 flex-col items-start rounded-xl border border-border px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-muted/50"
                  >
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                      Anterior
                    </span>
                    <span className="mt-1 line-clamp-1 w-full text-sm font-medium">{previousEssay.title}</span>
                  </button>
                ) : (
                  <span />
                )}
                {nextEssay && (
                  <button
                    type="button"
                    onClick={() => onSelect(nextEssay.id)}
                    className="group flex min-w-0 flex-col items-end rounded-xl border border-border px-4 py-3 text-right transition-colors hover:border-primary/40 hover:bg-muted/50"
                  >
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      Próxima
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                    <span className="mt-1 line-clamp-1 w-full text-sm font-medium">{nextEssay.title}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        {onStartEssay && (
          <div className="shrink-0 border-t border-border bg-card px-5 py-4 sm:flex sm:justify-end sm:px-10">
            <button
              type="button"
              onClick={onStartEssay}
              disabled={isStartingEssay}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm sm:w-auto font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isStartingEssay ? <LoaderCircle className="size-4 animate-spin" /> : <PenLine className="size-4" />}
              {isStartingEssay
                ? "Preparando sua redação..."
                : hasPreviousEssay
                  ? "Criar outra redação"
                  : "Escrever minha redação"}
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
