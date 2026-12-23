import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { usePlansDialog, type PlansTab } from "@/stores/plansDialog";

const TABS: PlansTab[] = ["overview", "purchases", "plans"];

/**
 * Os planos agora são um dialog global (PlansDialog, no layout).
 * Esta rota continua existindo para links antigos e favoritos: abre o dialog
 * (aceita ?aba=overview|purchases|plans) e volta para o dashboard.
 */
export default function PlansRedirect() {
  const navigate = useNavigate();
  const openPlans = usePlansDialog((state) => state.openPlans);

  useEffect(() => {
    // Lido aqui (e não com useSearchParams) para a página não precisar de Suspense.
    const tab = new URLSearchParams(window.location.search).get("aba") as PlansTab | null;
    openPlans(tab && TABS.includes(tab) ? tab : "overview");
    navigate("/", { replace: true });
  }, [openPlans, navigate]);

  return null;
}
