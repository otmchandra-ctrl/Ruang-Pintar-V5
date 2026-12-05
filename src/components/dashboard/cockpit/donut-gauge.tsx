"use client";

import * as React from "react";
import { motion } from "@/components/motion/motion-elements";

interface DonutGaugeProps {
  percentage: number;
  label: string;
  color?: "blue" | "indigo" | "emerald" | "amber" | "cyan";
  size?: number;
  displayValue?: string;
}

const COLOR_MAP = {
  blue: { stroke: "#2563EB" },
  indigo: { stroke: "#6366F1" },
  emerald: { stroke: "#10B981" },
  amber: { stroke: "#F59E0B" },
  cyan: { stroke: "#06B6D4" },
};

export function DonutGauge({
  percentage,
  label,
  color = "blue",
  size = 64,
  displayValue,
}: DonutGaugeProps) {
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const validPercentage = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (validPercentage / 100) * circumference;
  const config = COLOR_MAP[color] || COLOR_MAP.blue;

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="flex flex-col items-center text-center p-2 rounded-2xl hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90 transform"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={config.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            strokeLinecap="round"
          />
        </svg>

        <span className="absolute font-mono text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight">
          {displayValue ?? `${validPercentage}%`}
        </span>
      </div>

      <span className="mt-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400 line-clamp-1 max-w-[90px] text-center">
        {label}
      </span>
    </motion.div>
  );
}
