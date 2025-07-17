import { create } from 'zustand';

export const useProfileStore = create((set) => ({
  profileImage: "https://github.com/evilrabbit.png",
  setProfileImage: (image) => set({ profileImage: image }),
}));
