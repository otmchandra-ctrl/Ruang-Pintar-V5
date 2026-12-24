"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

const CLEAN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface MotionEffectProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  yOffset?: number;
  xOffset?: number;
  once?: boolean;
}

/**
 * Wrapper masuk-keluar bersih ala Animate UI Effect.
 * Mendukung scroll reveal berulang (once={false}) maupun sekali (once={true})
 * serta menghormati prefers-reduced-motion.
 */
export function MotionEffect({
  children,
  className = "",
  delay = 0,
  duration = 0.42,
  yOffset = 18,
  xOffset = 0,
  once = true,
}: MotionEffectProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, x: xOffset }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once, amount: 0.16 }}
      transition={{
        duration,
        delay,
        ease: CLEAN_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface MotionHighlightTextProps {
  children: React.ReactNode;
  className?: string;
  highlightClassName?: string;
  delay?: number;
}

/**
 * Teks dengan sorotan sapuan warna kiri-ke-kanan ala Animate UI HighlightText.
 */
export function MotionHighlightText({
  children,
  className = "",
  highlightClassName = "bg-blue-100/90",
  delay = 0.25,
}: MotionHighlightTextProps) {
  const reduceMotion = useReducedMotion();

  return (
    <span className={`relative inline-block px-1.5 py-0.5 rounded-lg ${className}`}>
      <motion.span
        aria-hidden="true"
        initial={reduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{
          duration: reduceMotion ? 0 : 0.6,
          delay: reduceMotion ? 0 : delay,
          ease: CLEAN_EASE,
        }}
        style={{ originX: 0 }}
        className={`absolute inset-0 -z-10 rounded-lg ${highlightClassName}`}
      />
      <span className="relative z-10">{children}</span>
    </span>
  );
}

export interface SlidingNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * Angka berhitung mulus dengan transisi vertikal halus saat masuk viewport.
 */
export function SlidingNumber({
  value,
  prefix = "",
  suffix = "",
  className = "",
}: SlidingNumberProps) {
  const reduceMotion = useReducedMotion();
  const ref = React.useRef<HTMLSpanElement>(null);
  const [hasEntered, setHasEntered] = React.useState(false);
  const [animatedValue, setAnimatedValue] = React.useState(0);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || reduceMotion) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduceMotion]);

  React.useEffect(() => {
    if (!hasEntered || reduceMotion) return;
    let rafId = 0;
    const durationMs = 700;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedValue(Math.round(eased * value));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasEntered, value, reduceMotion]);

  const shownValue = reduceMotion ? value : animatedValue;

  return (
    <motion.span
      ref={ref}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={reduceMotion || hasEntered ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.35, ease: CLEAN_EASE }}
      className={`num inline-block ${className}`}
    >
      {prefix}
      {shownValue.toLocaleString("id-ID")}
      {suffix}
    </motion.span>
  );
}

export interface AnimatedTabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export interface AnimatedTabsProps {
  items: AnimatedTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  layoutId?: string;
  className?: string;
}

/**
 * Tab dengan indikator pil meluncur mulus (shared layoutId) ala Animate UI Tabs.
 */
export function AnimatedTabs({
  items,
  activeId,
  onChange,
  layoutId = "landing-active-tab",
  className = "",
}: AnimatedTabsProps) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100 p-1.5 border border-slate-200/80 ${className}`}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={`relative px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer flex items-center gap-2 min-h-[40px] ${
              isActive
                ? "text-slate-900"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-white shadow-xs border border-slate-200/70"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 flex items-center gap-2 whitespace-nowrap">
              {item.icon}
              <span>{item.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export interface AnimatedTabPanelProps {
  activeKey: string;
  children: React.ReactNode;
  className?: string;
}

export function AnimatedTabPanel({
  activeKey,
  children,
  className = "",
}: AnimatedTabPanelProps) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activeKey}
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
        transition={{ duration: 0.24, ease: CLEAN_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export interface AnimatedAccordionItemProps {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}

/**
 * Accordion FAQ dengan tinggi konten terbuka-tutup mulus ala Animate UI Accordion.
 */
export function AnimatedAccordionItem({
  question,
  answer,
  isOpen,
  onToggle,
}: AnimatedAccordionItemProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white transition-colors hover:border-slate-300">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-4 p-5 text-left cursor-pointer"
      >
        <span className="text-base font-semibold text-slate-900 leading-snug">
          {question}
        </span>
        <motion.span
          animate={{ rotate: isOpen ? 45 : 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 26 }}
          className={`size-8 rounded-full flex items-center justify-center shrink-0 text-lg font-medium transition-colors ${
            isOpen
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-600"
          }`}
          aria-hidden="true"
        >
          +
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="content"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: CLEAN_EASE }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-1 text-base text-slate-600 leading-relaxed border-t border-slate-100">
              {answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Pembungkus gambar hero yang bergerak lembut hanya saat halaman di-scroll
 * (scroll up/down parallax, bukan goyang terus-menerus).
 */
export function ScrollLinkedHeroFrame({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
  });
  const y = useTransform(smoothProgress, [0, 1], [16, -24]);
  const scale = useTransform(smoothProgress, [0, 0.5, 1], [0.97, 1, 0.99]);

  return (
    <div ref={ref} className={className}>
      <motion.div
        style={reduceMotion ? undefined : { y, scale }}
        initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: CLEAN_EASE }}
      >
        {children}
      </motion.div>
    </div>
  );
}
