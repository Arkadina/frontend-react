import type { User } from "@/types";

export type UserState = {
  user: User | null;
};

export type UserActions = {
  setUser: (user: User) => void;
  clearUser: () => void;
  updateUser: (partial: Partial<User>) => void;
  setUserAvatarURL: (avatar_url: string) => void;
  setUserBannerURL: (banner_url: string) => void;
  setUserDescription: (description: string) => void;
  setUserPlanType: (plan_type: "premium" | "complete" | "free") => void;
};

export type UserStore = UserState & UserActions;
