import { create } from "zustand";

type LevelUpState = {
  open: boolean;
  from: number;
  to: number;
  /** Abre a comemoração em tela cheia. */
  celebrate: (from: number, to: number) => void;
  close: () => void;
};

export const useLevelUp = create<LevelUpState>((set) => ({
  open: false,
  from: 1,
  to: 1,
  celebrate: (from, to) => set({ open: true, from, to }),
  // Mantém from e to: a tela ainda aparece enquanto some.
  close: () => set({ open: false }),
}));
