import { createStore } from "zustand";
import type { ListsState, ListsStore } from "@/stores/listsStore/types";

export const defaultInitState: ListsState = {
  lists: null,
};

export const createListsStore = (initState: ListsState = defaultInitState) => {
  return createStore<ListsStore>()((set) => ({
    ...initState,
    setUserLists: (lists) => set(() => ({ lists })),
    clearUserLists: () => set(() => ({ lists: null })),
    addUserList: (list) =>
      set((state) => ({
        lists: state.lists ? [list, ...state.lists] : [list],
      })),
    removeUserListById: (list_id) =>
      set((state) => ({
        lists: state.lists ? state.lists.filter((list) => list.id !== list_id) : null,
      })),
  }));
};
