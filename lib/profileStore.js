import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand/react';

// Yeh ek mock user data hai. Asli app mein, aap login ke baad API se data fetch karenge.
const mockUser = {
  name: 'jatinarora',
  email: 'jatin7340158884anmol@gmail.com',
  profileImage: 'https://github.com/shadcn.png',
};

// Pehle ek "vanilla" (framework-agnostic) store banayein
const profileStore = createStore((set) => ({
  // Default state: user logged out hai
  isLoggedIn: false,
  user: null,

  // Login action: state ko update karke user ko logged in show karega
  login: () => {
    // Asli app mein yahan API call hogi.
    // Abhi ke liye, hum state ko direct set kar rahe hain.
    console.log('Logging in...');
    set({ isLoggedIn: true, user: mockUser });
  },

  // Logout action: user data ko clear karega aur logged out show karega
  logout: () => {
    console.log('Logging out...');
    set({ isLoggedIn: false, user: null });
  },
}));

// Fir, ek custom hook banayein jo 'zustand/react' se 'useStore' ka istemal karta hai.
// Yeh hook server rendering aur client hydration ko aasaani se handle karta hai.
export const useProfileStore = (selector) => useStore(profileStore, selector);
