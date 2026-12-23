import { createStore } from "zustand";
import type { UserState, UserStore } from "@/stores/userStore/types";

export const defaultInitState: UserState = {
  user: null,
};

export const createUserStore = (initState: UserState = defaultInitState) => {
  return createStore<UserStore>()((set) => ({
    ...initState,
    setUser: (user) =>
      set(() => ({
        user: {
          avatar_url: user.avatar_url,
          banner_url: user.banner_url,
          complete: user.complete,
          email: user.email,
          created_at: user.created_at,
          id: user.id,
          is_email_verified: user.is_email_verified,
          points: user.points,
          username: user.username,
          provider: user.provider,
          is_verified: user.is_verified,
          description: user.description,
          plan_type: user.plan_type,
          role: user.role,
          cpf: user.cpf,
        },
      })),
    clearUser: () => set(() => ({ user: null })),
    // Always return a new `user` object: mutating it in place keeps the same reference,
    // so components selecting `state.user` would never re-render.
    updateUser: (partial) => set((state) => (state.user ? { user: { ...state.user, ...partial } } : state)),
    setUserAvatarURL: (avatar_url) => set((state) => (state.user ? { user: { ...state.user, avatar_url } } : state)),
    setUserBannerURL: (banner_url) => set((state) => (state.user ? { user: { ...state.user, banner_url } } : state)),
    setUserDescription: (description) =>
      set((state) => (state.user ? { user: { ...state.user, description } } : state)),
    setUserPlanType: (plan_type) => set((state) => (state.user ? { user: { ...state.user, plan_type } } : state)),
  }));
};
