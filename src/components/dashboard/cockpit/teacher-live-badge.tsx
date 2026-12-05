"use client";

import * as React from "react";

const JAKARTA_TZ = "Asia/Jakarta";

function formatLiveDateBadge(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: JAKARTA_TZ,
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value || "";

  const dayShort = d
    .toLocaleDateString("id-ID", { timeZone: JAKARTA_TZ, weekday: "short" })
    .replace(/\.$/, "");
  const monthShort = d
    .toLocaleDateString("id-ID", { timeZone: JAKARTA_TZ, month: "short" })
    .replace(/\.$/, "");

  const capDay = dayShort.charAt(0).toUpperCase() + dayShort.slice(1);
  const capMonth = monthShort.charAt(0).toUpperCase() + monthShort.slice(1);
  const hh = get("hour") === "24" ? "00" : get("hour");

  return `${capDay}, ${get("day")} ${capMonth} • ${hh}:${get("minute")} WIB`;
}

export function TeacherLiveBadge({ className }: { className?: string }) {
  const [badgeText, setBadgeText] = React.useState<string>(() =>
    formatLiveDateBadge(new Date())
  );

  React.useEffect(() => {
    const update = () => setBadgeText(formatLiveDateBadge(new Date()));
    const now = new Date();
    const msToNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();

    let intervalId: ReturnType<typeof setInterval> | undefined;
    const timeoutId = setTimeout(
      () => {
        update();
        intervalId = setInterval(update, 60000);
      },
      Math.max(msToNextMinute, 1000)
    );

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  return (
    <span
      suppressHydrationWarning
      className={
        className ||
        "font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100/90 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 shadow-2xs whitespace-nowrap"
      }
    >
      {badgeText}
    </span>
  );
}
