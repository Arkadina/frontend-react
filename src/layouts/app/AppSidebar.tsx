import { BookOpen, Folder, House, LayoutDashboard, Package2, PencilLine, TrendingUp, Trophy } from "lucide-react";

import { Sidebar, SidebarContent } from "@/components/ui/sidebar";
import AppSidebarFooter from "@/layouts/app/AppSidebarFooter";
import AppSidebarHeader from "@/layouts/app/AppSidebarHeader";
import { NavMain, type NavItem } from "@/layouts/app/NavMain";
import { getListProgress } from "@/pages/listas/components/listProgress";
import { useListsStore } from "@/providers/ListStoreProvider";
import { useUserStore } from "@/providers/UserStoreProvider";
import { usePlansDialog } from "@/stores/plansDialog";

const studyItems = (listsInProgress: number): NavItem[] => [
  { title: "Visão geral", url: "/", icon: House },
  { title: "Questões", url: "/questoes", icon: LayoutDashboard },
  {
    title: "Minhas listas",
    url: "/listas",
    icon: Folder,
    badge: { count: listsInProgress, label: "em andamento" },
  },
  { title: "Simulados", url: "/simulados", icon: BookOpen },
  { title: "Redações", url: "/redacoes", icon: PencilLine },
  { title: "Meu desempenho", url: "/estatisticas", icon: TrendingUp },
  { title: "Ranking", url: "/ranking", icon: Trophy },
];

export function AppSidebar() {
  const isFree = useUserStore((state) => state.user?.plan_type === "free");
  const listsInProgress = useListsStore(
    (state) => state.lists?.filter((list) => getListProgress(list).status === "in_progress").length ?? 0,
  );

  const accountItems: NavItem[] = [
    {
      title: "Planos",
      icon: Package2,
      onClick: () => usePlansDialog.getState().openPlans(isFree ? "plans" : "overview"),
    },
  ];

  return (
    <Sidebar collapsible="icon">
      <AppSidebarHeader />
      <SidebarContent className="overflow-x-hidden px-3.5 pt-3 pb-4 group-data-[collapsible=icon]:overflow-y-auto">
        <NavMain groups={[studyItems(listsInProgress), accountItems]} />
      </SidebarContent>
      <AppSidebarFooter />
    </Sidebar>
  );
}
