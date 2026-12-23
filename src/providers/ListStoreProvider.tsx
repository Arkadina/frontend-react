import { createListsStore } from "@/stores/listsStore";
import type { ListsStore } from "@/stores/listsStore/types";
import { type ReactNode, createContext, useState, useContext } from "react";
import { useStore } from "zustand";

export type ListsStoreApi = ReturnType<typeof createListsStore>;
export const ListsStoreContext = createContext<ListsStoreApi | undefined>(undefined);

export interface ListsStoreProviderProps {
  children: ReactNode;
}

export const ListStoreProvider = ({ children }: ListsStoreProviderProps) => {
  const [store] = useState(createListsStore);

  return <ListsStoreContext.Provider value={store}>{children}</ListsStoreContext.Provider>;
};

export const useListsStore = <T,>(selector: (store: ListsStore) => T): T => {
  const useListsContext = useContext(ListsStoreContext);

  if (!useListsContext) {
    throw new Error(`useListsStore fora do context.`);
  }

  return useStore(useListsContext, selector);
};
