"use client";

import * as React from "react";
import { Sun, Moon, Clock, Check } from "lucide-react";
import { useTheme, type ThemeMode } from "./theme-provider";

const emptySubscribe = () => () => {};

export function ThemeSwitcher() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = React.useState(false);
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const options: { mode: ThemeMode; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      mode: "light",
      label: "Mode Siang",
      desc: "Tampilan terang & jernih",
      icon: <Sun className="h-4 w-4 text-amber-500" />,
    },
    {
      mode: "dark",
      label: "Mode Malam",
      desc: "Tampilan gelap nyaman di mata",
      icon: <Moon className="h-4 w-4 text-indigo-400" />,
    },
    {
      mode: "auto",
      label: "Sesuai Jam Device",
      desc: "Otomatis: 06.00-18.00 Siang, 18.00-06.00 Malam",
      icon: <Clock className="h-4 w-4 text-blue-500" />,
    },
  ];

  if (!mounted) {
    return (
      <div className="relative inline-block text-left" ref={containerRef}>
        <button
          type="button"
          aria-label="Pilih Mode Tampilan"
          className="relative flex items-center justify-center min-h-[44px] min-w-[44px] text-slate-500 p-2.5 rounded-xl cursor-pointer"
        >
          <Sun className="h-5 w-5 text-amber-500" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Pilih Mode Tampilan (Siang, Malam, Jam Device)"
        title="Pilih Mode Tampilan"
        className="relative flex items-center justify-center min-h-[44px] min-w-[44px] text-slate-500 hover:text-[#2563EB] hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 p-2.5 rounded-xl transition-colors cursor-pointer"
      >
        {theme === "light" && <Sun className="h-5 w-5 text-amber-500" />}
        {theme === "dark" && <Moon className="h-5 w-5 text-indigo-400" />}
        {theme === "auto" && (
          <div className="relative flex items-center justify-center">
            {resolvedTheme === "dark" ? (
              <Moon className="h-5 w-5 text-blue-400" />
            ) : (
              <Sun className="h-5 w-5 text-amber-500" />
            )}
            <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-white dark:ring-slate-900" />
          </div>
        )}
      </button>

      {isOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-slate-950/35 dark:bg-black/55 backdrop-blur-[2px] z-40 sm:hidden"
          />
          <div className="fixed sm:absolute right-4 sm:right-0 top-[4.75rem] sm:top-full mt-0 sm:mt-2 w-[calc(100vw-2rem)] max-w-xs sm:w-72 origin-top-right rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-700/80 shadow-[0_24px_60px_rgba(2,6,23,0.4)] p-2 z-50">
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700/70 mb-1.5 flex items-center justify-between gap-2">
              <div>
                <span className="text-[13px] font-bold text-slate-900 dark:text-white block">
                  Mode Tampilan
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih tema Siang, Malam, atau Auto
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                  resolvedTheme === "dark"
                    ? "bg-indigo-950/80 text-indigo-300 border border-indigo-700/60"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}
              >
                {resolvedTheme === "dark" ? "Malam" : "Siang"}
              </span>
            </div>

            <div className="space-y-1">
              {options.map((opt) => {
                const isSelected = theme === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => {
                      setTheme(opt.mode);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-blue-50 dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-300 ring-1 ring-blue-200/80 dark:ring-blue-500/40"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "bg-blue-100 dark:bg-blue-500/25"
                            : "bg-slate-100 dark:bg-slate-800"
                        }`}
                      >
                        {opt.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold leading-tight flex items-center gap-1.5">
                          <span>{opt.label}</span>
                          {opt.mode === "auto" && (
                            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/25 text-blue-700 dark:text-blue-300">
                              Auto
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                          {opt.desc}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 text-[#2563EB] dark:text-blue-400 flex-shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
