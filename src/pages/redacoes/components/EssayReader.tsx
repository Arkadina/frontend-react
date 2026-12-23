import type { ReactNode } from "react";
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
        <span key={index} className="block text-center font-semibold text-base">
          {titleMatch[1]}
        </span>
      );
    }

    const refMatch = part.match(/^<ref>([\s\S]*?)<\/ref>$/i);
    if (refMatch) {
      return (
        <span key={index} className="text-sm">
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
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden border-primary/20 bg-card p-0 sm:max-w-2xl"
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[68ch] px-5 py-8 sm:px-8 sm:py-10">
            <SheetHeader>
              <div className="mb-5 flex items-start gap-3">
                <div className="mt-1 hidden size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground sm:flex">
                  <ScrollText className="size-5" />
                </div>
                <SheetTitle className="text-xl font-semibold leading-[1.15] tracking-tight sm:text-3xl">
                  {essay.title}
                </SheetTitle>
              </div>
              <SheetDescription className="text-sm text-foreground/85">{essay.description}</SheetDescription>
            </SheetHeader>
            <div className="mt-4 border-t border-border/70 pt-7 sm:mt-6 sm:pt-8">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold">
                <BookOpen className="size-4 text-primary" />
                <span>Textos motivadores</span>
                <span className="ml-2 font-normal text-muted-foreground tabular-nums">{textBlocks.length}</span>
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">Leia todos antes de escolher o seu ponto de vista.</p>

              <div className="mt-6 space-y-8 sm:mt-8 sm:space-y-10">
                {textBlocks.map((block, index) => {
                  const label = `Texto ${ROMAN[index] ?? index + 1}`;

                  return (
                    <section key={`texto-${index}`} aria-labelledby={`texto-${index}`}>
                      <p
                        id={`texto-${index}`}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
                      >
                        <span className="flex size-6 items-center justify-center rounded-md bg-primary-soft text-xs text-primary-soft-foreground">
                          {index + 1}
                        </span>
                        {label}
                      </p>
                      {block.text && (
                        <p className="mt-3 whitespace-pre-line text-base leading-7 text-foreground/80 sm:mt-4 sm:leading-8">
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
                              className="max-h-[520px] w-full rounded-xl border border-border/60 object-contain"
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            </div>

            <p className="mt-9 flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary-soft/70 px-4 py-4 text-sm leading-6 text-primary-soft-foreground/70 sm:mt-12 sm:px-5">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Os textos são ponto de partida, não resposta pronta: construa argumentos próprios e relacione as
                perspectivas apresentadas.
              </span>
            </p>

            {onSelect && (previousEssay || nextEssay) && (
              <div className="mt-8 grid gap-3 border-t border-border/70 pt-6 sm:mt-10 sm:grid-cols-2">
                {previousEssay ? (
                  <button
                    type="button"
                    onClick={() => onSelect(previousEssay.id)}
                    className="group flex min-w-0 flex-col items-start rounded-xl border border-primary/20 bg-primary-soft/30 px-4 py-3 text-left transition-colors hover:border-primary hover:bg-primary-soft"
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
                    className="group flex min-w-0 flex-col items-end rounded-xl border border-primary/20 bg-primary-soft/30 px-4 py-3 text-right transition-colors hover:border-primary hover:bg-primary-soft"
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
          <div className="border-t border-border/70 bg-card px-5 py-4 sm:px-8">
            <button
              type="button"
              onClick={onStartEssay}
              disabled={isStartingEssay}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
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
