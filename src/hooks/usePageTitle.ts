import { useEffect } from "react";

import { SITE_NAME } from "@/constants/origin";

/** Título da aba: "Listas | Highus". */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
