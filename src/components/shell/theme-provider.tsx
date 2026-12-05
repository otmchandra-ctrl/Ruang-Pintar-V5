"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

export type ThemeMode = "light" | "dark" | "auto";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = React.createContext<ThemeContextType | undefined>(undefined);
const STORAGE_KEY = "rp-theme";

function getAutoTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  const hour = new Date().getHours();
  return hour >= 18 || hour < 6 ? "dark" : "light";
}

function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "auto";
  try {
    const val = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    return val === "light" || val === "dark" || val === "auto" ? val : "auto";
  } catch {
    return "auto";
  }
}

function subscribeStorage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLandingPage = pathname === "/";

  const theme = React.useSyncExternalStore(
    subscribeStorage,
    getStoredTheme,
    () => "auto" as ThemeMode
  );

  const resolvedTheme: ResolvedTheme = React.useMemo(() => {
    if (isLandingPage) return "light";
    if (theme === "light") return "light";
    if (theme === "dark") return "dark";
    return getAutoTheme();
  }, [theme, isLandingPage]);

  React.useEffect(() => {
    if (isLandingPage) {
      document.documentElement.classList.remove("dark");
      return;
    }
    if (resolvedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [resolvedTheme, isLandingPage]);

  React.useEffect(() => {
    if (theme !== "auto" || isLandingPage) return;
    const interval = setInterval(() => {
      const computed = getAutoTheme();
      if (computed === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [theme, isLandingPage]);

  const setTheme = React.useCallback((newMode: ThemeMode) => {
    try {
      localStorage.setItem(STORAGE_KEY, newMode);
      window.dispatchEvent(new Event("storage"));
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

const defaultThemeContext: ThemeContextType = {
  theme: "auto",
  resolvedTheme: "light",
  setTheme: () => {},
};

export function useTheme() {
  const context = React.useContext(ThemeContext);
  return context || defaultThemeContext;
}
