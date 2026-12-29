import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "../store/themeStore"


export default function ThemeToggle() {

    const theme = useThemeStore((state) => state.theme);
    const toggleTheme = useThemeStore((state) => state.toggleTheme)

  return (
    <button
    type="button"
    onClick={toggleTheme}
    aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground"
    >
        {theme === "dark" ? <Sun size={18}/> : <Moon size={18}/>}
    </button>
  )
}
