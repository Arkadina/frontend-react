import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import LevelUpOverlay from "@/components/shared/LevelUpOverlay";
import PageLoader from "@/components/shared/PageLoader";
import UserCompleteForm from "@/components/shared/UserCompleteForm";
import { AppSidebar } from "@/layouts/app/AppSidebar";
import Header from "@/layouts/app/header/Header";
import PlansDialog from "@/pages/planos/components/PlansDialog";
import { ListStoreProvider } from "@/providers/ListStoreProvider";
import { MathJaxProvider } from "@/providers/MathJaxProvider";
import { SessionSync } from "@/providers/SessionSync";
import { UserStoreProvider } from "@/providers/UserStoreProvider";

/** O SidebarProvider grava esta preferência em cookie quando a pessoa abre ou fecha o menu. */
const isSidebarOpen = () => !document.cookie.split("; ").includes("sidebar_state=false");

/** Ao trocar de página, volta para o topo (o navegador só faz isso em navegação completa). */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function AppLayout() {
  return (
    <UserStoreProvider>
      <ListStoreProvider>
        <SessionSync />
        <ScrollToTop />
        <MathJaxProvider>
          <SidebarProvider defaultOpen={isSidebarOpen()}>
            <AppSidebar />
            <SidebarInset className="min-w-0 bg-canvas print:bg-transparent">
              <Header />
              <div className="flex min-w-0 flex-1">
                <Suspense fallback={<PageLoader />}>
                  <Outlet />
                </Suspense>
              </div>
            </SidebarInset>
          </SidebarProvider>
          <UserCompleteForm />
          <PlansDialog />
          <LevelUpOverlay />
        </MathJaxProvider>
      </ListStoreProvider>
    </UserStoreProvider>
  );
}
