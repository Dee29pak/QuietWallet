import { create } from "zustand";

const KEY = "quietwallet-theme"

function getInitialTheme() {
    const saved = localStorage.getItem(KEY);
    if(saved === "light" || saved === "dark") return saved;
    // First visit: follow the computer's setting
    return window.matchMedia("(prefers-color-schema: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
    document.documentElement.classList.toggle("dark", theme === "dark");
}

const initialTheme = getInitialTheme();
applyTheme(initialTheme);  // runs once when the app loads

export const useThemeStore = create((set, get) => ({
    theme: initialTheme,
    toggleTheme: () => {
        const next = get().theme === "dark" ? "light" : "dark";
        localStorage.setItem(KEY, next);
        applyTheme(next);
        set({theme: next});
    },
}));