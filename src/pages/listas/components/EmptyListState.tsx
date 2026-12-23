import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, PenTool, Sparkles } from "lucide-react";

import GenerateListDialog from "@/pages/questoes/components/GenerateListDialog";

export default function EmptyListState() {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-4 py-12 md:py-16">
      <div className="mb-8 max-w-[500px] space-y-2 text-center">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Comece seus estudos agora</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Você ainda não tem nenhuma lista. Escolha uma das opções abaixo para começar a praticar.
        </p>
      </div>

      <div className="grid w-full max-w-4xl grid-cols-1 gap-4 md:grid-cols-3">
        <Link to="/questoes" className="h-full">
          <OptionCard
            icon={<BookOpen className="size-5" />}
            title="Banco de questões"
            description="Explore uma vasta coleção de questões de diferentes disciplinas."
            action="Explorar questões"
          />
        </Link>

        <GenerateListDialog>
          <button type="button" className="h-full text-left">
            <OptionCard
              icon={<PenTool className="size-5" />}
              title="Lista personalizada"
              description="Crie uma lista do seu jeito, escolhendo a disciplina e o assunto."
              action="Criar agora"
            />
          </button>
        </GenerateListDialog>

        <Link to="/simulados" className="h-full">
          <OptionCard
            icon={<Sparkles className="size-5" />}
            title="Simulados prontos"
            description="Pratique com simulados oficiais."
            action="Ver simulados"
          />
        </Link>
      </div>
    </div>
  );
}

function OptionCard({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action: string;
}) {
  return (
    <div className="group flex h-full flex-col justify-between rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/40">
      <div className="space-y-4">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground transition-colors">
          {icon}
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        </div>
      </div>
      <span className="mt-6 flex items-center gap-2 text-sm font-semibold text-primary">
        {action}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </div>
  );
}
