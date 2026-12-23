import { Navigate, useLocation } from "react-router-dom";

import { safeRedirect } from "@/utils/safeRedirect";

/** Links do app antigo (`/dashboard/...`) continuam funcionando. */
export default function LegacyDashboardRedirect() {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={safeRedirect(`${pathname}${search}${hash}`)} replace />;
}
