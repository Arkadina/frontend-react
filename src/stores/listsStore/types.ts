import type { UserListWithQuestionsAnswered } from "@/types";

export type ListsState = {
  lists: UserListWithQuestionsAnswered[] | null;
};

export type ListsActions = {
  setUserLists: (lists: UserListWithQuestionsAnswered[]) => void;
  clearUserLists: () => void;
  addUserList: (list: UserListWithQuestionsAnswered) => void;
  removeUserListById: (list_id: string) => void;
};

export type ListsStore = ListsState & ListsActions;
