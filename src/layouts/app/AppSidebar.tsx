import { BookOpen, FileQuestion, Folder, House, PencilLine, TrendingUp } from "lucide-react";

import { Sidebar, SidebarContent } from "@/components/ui/sidebar";
import AppSidebarFooter from "@/layouts/app/AppSidebarFooter";
import AppSidebarHeader from "@/layouts/app/AppSidebarHeader";
import { NavMain, type NavGroup } from "@/layouts/app/NavMain";

const NAV_GROUPS: NavGroup[] = [
  { items: [{ title: "Visão geral", url: "/", icon: House }] },
  {
    label: "Praticar",
    items: [
      { title: "Questões", url: "/questoes", icon: FileQuestion },
      { title: "Simulados", url: "/simulados", icon: BookOpen },
      { title: "Redações", url: "/redacoes", icon: PencilLine },
    ],
  },
  {
    label: "Acompanhar",
    items: [
      { title: "Minhas listas", url: "/listas", icon: Folder },
      { title: "Meu desempenho", url: "/estatisticas", icon: TrendingUp },
    ],
  },
];

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <AppSidebarHeader />
      <SidebarContent className="overflow-x-hidden px-3 pt-2 pb-4 group-data-[collapsible=icon]:overflow-y-auto">
        <NavMain groups={NAV_GROUPS} />
      </SidebarContent>
      <AppSidebarFooter />
    </Sidebar>
  );
}
