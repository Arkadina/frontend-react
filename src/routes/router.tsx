import type { ComponentType } from "react";
import { createBrowserRouter, Outlet } from "react-router-dom";

import FullPageLoader from "@/components/shared/FullPageLoader";
import AppLayout from "@/layouts/app/AppLayout";
import AuthLayout from "@/layouts/auth/AuthLayout";
import AuthCallbackPage from "@/pages/auth/AuthCallbackPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import LoginPage from "@/pages/auth/LoginPage";
import SignUpPage from "@/pages/auth/SignUpPage";
import UpdatePasswordPage from "@/pages/auth/UpdatePasswordPage";
import NotFoundPage from "@/pages/NotFoundPage";
import { GuestOnly, RequireAuth } from "@/routes/guards";
import LegacyDashboardRedirect from "@/routes/LegacyDashboardRedirect";
import RouteError from "@/routes/RouteError";

/** Baixa o código da página só quando ela é aberta. */
const page = (load: () => Promise<{ default: ComponentType }>) => ({
  lazy: async () => ({ Component: (await load()).default }),
});

export const router = createBrowserRouter([
  {
    element: <Outlet />,
    errorElement: <RouteError />,
    HydrateFallback: FullPageLoader,
    children: [
      {
        element: <AuthLayout />,
        children: [
          {
            element: <GuestOnly />,
            children: [
              { path: "/login", element: <LoginPage /> },
              { path: "/signup", element: <SignUpPage /> },
            ],
          },
          { path: "/esqueci-minha-senha", element: <ForgotPasswordPage /> },
          {
            element: <RequireAuth />,
            children: [{ path: "/atualizar-senha", element: <UpdatePasswordPage /> }],
          },
        ],
      },
      { path: "/auth/callback", element: <AuthCallbackPage /> },
      { path: "/success", ...page(() => import("@/pages/planos/PaymentSuccessPage")) },
      { path: "/dashboard/*", element: <LegacyDashboardRedirect /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              {
                errorElement: <RouteError />,
                children: [
                  { path: "/", ...page(() => import("@/pages/dashboard/DashboardPage")) },
                  { path: "/questoes", ...page(() => import("@/pages/questoes/QuestionsPage")) },
                  { path: "/questoes/:id", ...page(() => import("@/pages/questoes/QuestionDetailPage")) },
                  { path: "/listas", ...page(() => import("@/pages/listas/ListsPage")) },
                  { path: "/listas/:id", ...page(() => import("@/pages/listas/ListDetailPage")) },
                  { path: "/simulados", ...page(() => import("@/pages/simulados/ExamsPage")) },
                  { path: "/simulados/:id", ...page(() => import("@/pages/simulados/ExamDetailPage")) },
                  { path: "/simulados/:id/:attempt", ...page(() => import("@/pages/simulados/ExamAttemptPage")) },
                  {
                    path: "/simulados/:id/:attempt/resultado",
                    ...page(() => import("@/pages/simulados/ExamResultPage")),
                  },
                  { path: "/redacoes", ...page(() => import("@/pages/redacoes/EssaysPage")) },
                  { path: "/redacoes/:id", ...page(() => import("@/pages/redacoes/EssayDetailPage")) },
                  { path: "/estatisticas", ...page(() => import("@/pages/estatisticas/StatisticsPage")) },
                  { path: "/perfil", ...page(() => import("@/pages/perfil/ProfilePage")) },
                  { path: "/planos", ...page(() => import("@/pages/planos/PlansPage")) },
                  { path: "/ranking", ...page(() => import("@/pages/ranking/RankingPage")) },
                  { path: "/admin", ...page(() => import("@/pages/admin/AdminPage")) },
                  { path: "/admin/cupons", ...page(() => import("@/pages/admin/CouponsPage")) },
                  ...(import.meta.env.DEV
                    ? [{ path: "/dev/niveis", ...page(() => import("@/pages/dev/LevelsPreviewPage")) }]
                    : []),
                ],
              },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
