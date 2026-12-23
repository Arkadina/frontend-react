import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, FileQuestion, Folder } from "lucide-react";

import ProfileHero from "@/components/shared/ProfileHero";
import { Card } from "@/components/ui/card";
import { useUserActivity } from "@/hooks/user/useUserActivity";
import { useProfileMetrics } from "@/hooks/user/useProfileMetrics";
import { usePageTitle } from "@/hooks/usePageTitle";
import ContinueStudying from "@/pages/dashboard/components/ContinueStudying";
import DailyActivityHeatmap from "@/pages/dashboard/components/DailyActivityHeatmap";
import DashboardListSection from "@/pages/dashboard/components/DashboardListSection";
import PerformanceOverview from "@/pages/dashboard/components/PerformanceOverview";
import QuestionGoalsCard from "@/pages/dashboard/components/QuestionGoalsCard";
import { RecentComments, RecentQuestions } from "@/pages/dashboard/components/RecentActivity";
import StudyRhythmCard from "@/pages/dashboard/components/StudyRhythmCard";

const QUICK_ACTIONS = [
  { href: "/questoes", label: "Resolver questões", description: "Pratique por matéria", icon: FileQuestion },
  { href: "/listas", label: "Minhas listas", description: "Continue de onde parou", icon: Folder },
  { href: "/simulados", label: "Fazer simulado", description: "Teste seus conhecimentos", icon: BookOpen },
];

export default function DashboardPage() {
  usePageTitle("Visão geral");
  const metrics = useProfileMetrics();
  const { streak } = useUserActivity();

  return (
    <div className="w-full">
      <ProfileHero metrics={metrics} />

      <main className="page-container grid gap-6 py-6 pb-12 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <nav aria-label="Atalhos" className="grid gap-3 sm:grid-cols-3">
            {QUICK_ACTIONS.map(({ href, label, description, icon: Icon }) => (
              <Link
                key={href}
                to={href}
                className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-xs text-muted-foreground">{description}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary sm:hidden 2xl:block" />
              </Link>
            ))}
          </nav>

          <ContinueStudying />
          <PerformanceOverview />
          <DashboardListSection />

          <div className="grid gap-6 lg:grid-cols-2">
            <RecentQuestions />
            <RecentComments />
          </div>
        </div>

        <aside className="grid content-start gap-6 md:grid-cols-2 xl:grid-cols-1">
          <StudyRhythmCard streak={streak} />
          <QuestionGoalsCard />
          <Card className="min-w-0 p-5 md:col-span-2 xl:col-span-1">
            <h2 className="mb-4 text-base font-semibold">Atividade recente</h2>
            <DailyActivityHeatmap />
          </Card>
        </aside>
      </main>
    </div>
  );
}
