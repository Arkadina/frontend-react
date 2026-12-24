import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { InstitutionList } from "@/constants/institutions";
import { useQuestionFilterOptions } from "@/hooks/useQuestionFilterOptions";
import { adminKeys, fetchCatalog } from "@/pages/admin/lib/api";

/** Compara nomes sem diferenciar maiúsculas, acentos nem espaços extras. */
export const normalizeInstitution = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

/** Instituições da lista fixa (com logo) mais as já usadas em séries, provas e questões. */
export function useInstitutionOptions(): string[] {
  // Só lê o catálogo que a página do admin já carregou.
  const { data: catalog } = useQuery({ queryKey: adminKeys.catalog, queryFn: fetchCatalog, enabled: false });
  const { options } = useQuestionFilterOptions();

  return useMemo(() => {
    const known = Object.keys(InstitutionList);
    const used = [
      ...(catalog?.series ?? []).map((item) => item.institution),
      ...(catalog?.exams ?? []).map((item) => item.institution),
      ...options.institution.map((item) => item.value),
    ];

    const seen = new Set(known.map(normalizeInstitution));
    const extra: string[] = [];
    for (const name of used) {
      const key = normalizeInstitution(name ?? "");
      if (!name || !key || seen.has(key)) continue;
      seen.add(key);
      extra.push(name);
    }

    return [...known, ...extra.sort((a, b) => a.localeCompare(b, "pt-BR"))];
  }, [catalog, options.institution]);
}
