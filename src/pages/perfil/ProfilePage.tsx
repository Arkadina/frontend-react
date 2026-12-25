import { useSearchParams } from "react-router-dom";
import { Award, List, Loader2, Pencil } from "lucide-react";

import EmptyBlock from "@/pages/perfil/components/EmptyBlock";
import ProfileHero from "@/components/shared/ProfileHero";
import SectionTabs from "@/components/shared/SectionTabs";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useProfileMetrics } from "@/hooks/user/useProfileMetrics";
import DialogUpdatePerfil from "@/pages/perfil/components/DialogUpdatePerfil";
import XpTab from "@/pages/perfil/components/XpTab";
import { useUserStore } from "@/providers/UserStoreProvider";

const TABS = [
  { value: "overview", label: "Visão geral" },
  { value: "xp", label: "XP" },
  { value: "lists", label: "Listas" },
  { value: "achievements", label: "Conquistas" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export default function ProfilePage() {
  usePageTitle("Meu perfil");
  const user = useUserStore((state) => state.user);
  const metrics = useProfileMetrics();
  // Na URL (?aba=xp) para o topo do app poder abrir direto no histórico.
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: Tab = TABS.find(({ value }) => value === searchParams.get("aba"))?.value ?? "overview";
  const setTab = (next: Tab) => setSearchParams(next === "overview" ? {} : { aba: next }, { replace: true });

  if (!user) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Carregando perfil" />
      </div>
    );
  }

  return (
    <main className="w-full pb-12">
      <ProfileHero metrics={metrics} actions={<DialogUpdatePerfil />} />

      <div className="page-container pt-4">
        <SectionTabs
          ariaLabel="Seções do perfil"
          value={tab}
          onValueChange={setTab}
          tabs={[...TABS]}
        />

        <div className="mt-6">
          {tab === "overview" && (
            <section className="max-w-3xl rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold">Sobre</h2>
                <DialogUpdatePerfil
                  trigger={
                    <Button variant="ghost" size="icon" aria-label="Editar descrição">
                      <Pencil className="size-4" />
                    </Button>
                  }
                />
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {user.description || "Você ainda não escreveu nada sobre você."}
              </p>
            </section>
          )}
          {tab === "xp" && <XpTab />}
          {tab === "lists" && (
            <EmptyBlock
              icon={List}
              title="Nenhuma lista pública"
              description="As listas criadas aparecerão aqui quando você decidir compartilhá-las com a comunidade."
            />
          )}
          {tab === "achievements" && (
            <EmptyBlock
              icon={Award}
              title="Nenhuma conquista desbloqueada"
              description="Suas conquistas aparecem aqui conforme você avança nos estudos."
            />
          )}
        </div>
      </div>
    </main>
  );
}
