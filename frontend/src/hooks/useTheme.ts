import { createContext, useContext } from "react"

export type Theme = "light" | "dark" | "system"
export type Resolved = "light" | "dark"

export const ThemeCtx = createContext<{
  theme: Theme
  resolved: Resolved
  setTheme: (t: Theme) => void
} | null>(null)

export function useTheme() {
  const ctx = useContext(ThemeCtx)
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider")
  return ctx
}
