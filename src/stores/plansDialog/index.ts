import { create } from "zustand";

export type PlansTab = "overview" | "purchases" | "plans";

type PlansDialogState = {
  open: boolean;
  tab: PlansTab;
  /** Abre o dialog de planos em qualquer tela (header, sidebar, avisos de limite). */
  openPlans: (tab?: PlansTab) => void;
  setTab: (tab: PlansTab) => void;
  setOpen: (open: boolean) => void;
};

export const usePlansDialog = create<PlansDialogState>((set) => ({
  open: false,
  tab: "overview",
  openPlans: (tab = "overview") => set({ open: true, tab }),
  setTab: (tab) => set({ tab }),
  setOpen: (open) => set({ open }),
}));
