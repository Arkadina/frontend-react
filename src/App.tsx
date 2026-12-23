import { Analytics } from "@vercel/analytics/react";
import { ThemeProvider } from "next-themes";
import { RouterProvider } from "react-router-dom";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ReactQueryProvider from "@/providers/ReactQueryProvider";
import { SessionProvider } from "@/providers/SessionProvider";
import { router } from "@/routes/router";

export default function App() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
      // Quem aplica o tema antes da primeira pintura é o script do index.html.
      scriptProps={{ type: "application/json" }}
    >
      <ReactQueryProvider>
        <SessionProvider>
          <TooltipProvider>
            <RouterProvider router={router} />
          </TooltipProvider>
        </SessionProvider>
      </ReactQueryProvider>
      <Toaster position="bottom-right" />
      <Analytics />
    </ThemeProvider>
  );
}
