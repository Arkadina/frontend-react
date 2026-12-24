import { Link } from "react-router-dom";
import { X } from "lucide-react";

import LogoMark from "@/assets/LogoMark";
import { Button } from "@/components/ui/button";
import { SidebarHeader, useSidebar } from "@/components/ui/sidebar";

export default function AppSidebarHeader() {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarHeader className="h-16 shrink-0 flex-row items-center justify-between bg-sidebar-brand px-[22px]">
      {/* Recolhido, o corte deixa só o símbolo à mostra, sem trocar de logotipo. */}
      <Link
        to="/"
        aria-label="Highus, página inicial"
        onClick={() => setOpenMobile(false)}
        className="flex w-28 overflow-hidden outline-none transition-[width] duration-200 ease-linear focus-visible:ring-2 focus-visible:ring-white group-data-[collapsible=icon]:w-6"
      >
        {/* O filtro deixa o logotipo todo branco, para ler sobre o azul. */}
        <LogoMark className="h-8 w-24 shrink-0 brightness-0 invert" aria-hidden />
      </Link>

      {isMobile && (
        <Button
          variant="ghost"
          size="icon"
          className="-mr-2 text-white hover:bg-white/15 hover:text-white dark:hover:bg-white/15"
          aria-label="Fechar menu"
          onClick={() => setOpenMobile(false)}
        >
          <X />
        </Button>
      )}
    </SidebarHeader>
  );
}
