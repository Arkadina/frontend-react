import { Link } from "react-router-dom";
import { X } from "lucide-react";

import Brand from "@/components/shared/Brand";
import { Button } from "@/components/ui/button";
import { SidebarHeader, useSidebar } from "@/components/ui/sidebar";

export default function AppSidebarHeader() {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarHeader className="h-16 shrink-0 flex-row items-center justify-between px-5">
      {/* Recolhido, o corte deixa só o símbolo à mostra, sem trocar de logotipo. */}
      <Link
        to="/"
        aria-label="Highus, página inicial"
        onClick={() => setOpenMobile(false)}
        className="flex w-28 overflow-hidden rounded-md outline-none transition-[width] duration-200 ease-linear focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:w-6"
      >
        <Brand className="shrink-0" />
      </Link>

      {isMobile && (
        <Button
          variant="ghost"
          size="icon"
          className="-mr-2 text-muted-foreground"
          aria-label="Fechar menu"
          onClick={() => setOpenMobile(false)}
        >
          <X />
        </Button>
      )}
    </SidebarHeader>
  );
}
