"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  THEME_STORAGE_KEY,
  getColorSchemeDirective,
  resolveThemeAtHour,
  type ResolvedTheme,
  type ThemeMode,
} from "@/lib/teacher/theme";

export type { ThemeMode, ResolvedTheme };

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = React.createContext<ThemeContextType | undefined>(undefined);

function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "auto";
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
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

function applyDocumentTheme(resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  const isDark = resolved === "dark";
  const directive = getColorSchemeDirective(resolved);
  const root = document.documentElement;

  root.classList.toggle("dark", isDark);
  root.style.colorScheme = directive;

  const csMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (csMeta) {
    csMeta.content = directive;
  }

  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.content = isDark ? "#0B1120" : "#2563EB";
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLandingPage = pathname === "/";

  const theme = React.useSyncExternalStore(
    subscribeStorage,
    getStoredTheme,
    () => "auto" as ThemeMode
  );

  // Sync device local hour cleanly after mount, on intervals, and when resuming PWA
  const [deviceHour, setDeviceHour] = React.useState<number>(() =>
    typeof window !== "undefined" ? new Date().getHours() : 9
  );

  const resolvedTheme: ResolvedTheme = React.useMemo(
    () => resolveThemeAtHour(theme, deviceHour, isLandingPage),
    [theme, deviceHour, isLandingPage]
  );

  React.useEffect(() => {
    applyDocumentTheme(resolvedTheme);
  }, [resolvedTheme]);

  React.useEffect(() => {
    if (isLandingPage) return;

    const refreshHour = () => {
      const nextHour = new Date().getHours();
      setDeviceHour(nextHour);
      applyDocumentTheme(resolveThemeAtHour(getStoredTheme(), nextHour, false));
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        refreshHour();
      }
    };

    const interval = window.setInterval(refreshHour, 30000);
    window.addEventListener("focus", refreshHour);
    window.addEventListener("pageshow", refreshHour);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshHour);
      window.removeEventListener("pageshow", refreshHour);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isLandingPage]);

  const setTheme = React.useCallback((newMode: ThemeMode) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, newMode);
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
