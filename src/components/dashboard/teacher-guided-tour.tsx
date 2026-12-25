"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  TEACHER_GUIDED_TOUR_STEPS,
  TEACHER_TOUR_STORAGE_KEY,
  shouldAutoStartGuidedTour,
} from "@/lib/teacher/mobile-shell";
import { isAuthSuccessKind } from "@/components/ui/auth-success-dialog";
import type { ShellRole } from "@/components/shell/navigation";

interface TeacherGuidedTourProps {
  role: ShellRole;
  isSuperAdmin?: boolean;
  onboardingWillAutoOpen: boolean;
}

function TeacherGuidedTourInner({
  role,
  isSuperAdmin = false,
  onboardingWillAutoOpen,
}: TeacherGuidedTourProps) {
  const searchParams = useSearchParams();
  const hasAuthSuccessParam = isAuthSuccessKind(searchParams.get("auth"));

  const [isOpen, setIsOpen] = React.useState(false);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [authDone, setAuthDone] = React.useState(!hasAuthSuccessParam);
  const [onboardingDone, setOnboardingDone] = React.useState(!onboardingWillAutoOpen);

  React.useEffect(() => {
    const onAuthClosed = () => setAuthDone(true);
    const onOnboardingClosed = () => setOnboardingDone(true);
    const onManualStart = () => {
      setStepIndex(0);
      setIsOpen(true);
    };

    window.addEventListener("rp:auth-success-dismissed", onAuthClosed);
    window.addEventListener("rp:teacher-onboarding-closed", onOnboardingClosed);
    window.addEventListener("rp:start-teacher-tour", onManualStart);

    return () => {
      window.removeEventListener("rp:auth-success-dismissed", onAuthClosed);
      window.removeEventListener("rp:teacher-onboarding-closed", onOnboardingClosed);
      window.removeEventListener("rp:start-teacher-tour", onManualStart);
    };
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    let alreadySeen = true;
    try {
      alreadySeen = window.localStorage.getItem(TEACHER_TOUR_STORAGE_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    const canAuto = shouldAutoStartGuidedTour({
      role,
      isSuperAdmin,
      onboardingOpen: !onboardingDone,
      authDialogOpen: !authDone,
      alreadySeen,
    });

    if (canAuto) {
      const timer = window.setTimeout(() => {
        setStepIndex(0);
        setIsOpen(true);
      }, 380);
      return () => window.clearTimeout(timer);
    }
  }, [role, isSuperAdmin, onboardingDone, authDone]);

  const currentStep = TEACHER_GUIDED_TOUR_STEPS[stepIndex] ?? TEACHER_GUIDED_TOUR_STEPS[0];

  React.useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;

    const highlightedIds: string[] = [];
    const targetEl = document.getElementById(currentStep.targetId);

    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      targetEl.classList.add(
        "relative",
        "z-50",
        "ring-2",
        "ring-[#2563EB]",
        "shadow-2xl"
      );
      if (currentStep.targetId.startsWith("rp-tour-tile-")) {
        targetEl.classList.add("bg-white/95", "dark:bg-[#131C31]", "rounded-xl");
      }
      highlightedIds.push(currentStep.targetId);
    }

    return () => {
      for (const id of highlightedIds) {
        const el = document.getElementById(id);
        if (el) {
          el.classList.remove(
            "relative",
            "z-50",
            "ring-2",
            "ring-[#2563EB]",
            "shadow-2xl",
            "bg-white/95",
            "dark:bg-[#131C31]"
          );
        }
      }
    };
  }, [isOpen, currentStep]);

  const markFinished = () => {
    try {
      window.localStorage.setItem(TEACHER_TOUR_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
    setIsOpen(false);
  };

  if (!isOpen) return null;

  const total = TEACHER_GUIDED_TOUR_STEPS.length;
  const progressPct = Math.round(((stepIndex + 1) / total) * 100);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={markFinished}
        className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1.5px] transition-opacity"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rp-tour-title"
        className="fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 w-[calc(100%-2rem)] max-w-[408px] z-50 rounded-xl bg-white/85 dark:bg-[#131C31]/90 backdrop-blur-xl text-slate-900 dark:text-slate-100 shadow-[0_20px_50px_rgba(15,23,42,0.22)] p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="num text-xs font-bold text-[#2563EB] dark:text-blue-400">
            Langkah {stepIndex + 1} dari {total}
          </span>
          <button
            type="button"
            onClick={markFinished}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer px-2 py-1 rounded-md"
          >
            Lewati Tutorial
          </button>
        </div>

        <div className="w-full h-1 rounded-full bg-slate-200/70 dark:bg-slate-700/70 overflow-hidden">
          <div
            className="h-full bg-[#2563EB] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-1">
          <h3
            id="rp-tour-title"
            className="font-display text-sm font-bold text-slate-900 dark:text-white"
          >
            {currentStep.title}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {currentStep.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Sebelumnya
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => {
              if (stepIndex < total - 1) {
                setStepIndex((i) => i + 1);
              } else {
                markFinished();
              }
            }}
            className="h-9 px-4 rounded-lg rp-pill-active text-white text-xs font-semibold cursor-pointer"
          >
            {stepIndex === total - 1 ? "Selesai" : "Lanjut →"}
          </button>
        </div>
      </div>
    </>
  );
}

export function TeacherGuidedTour(props: TeacherGuidedTourProps) {
  return (
    <React.Suspense fallback={null}>
      <TeacherGuidedTourInner {...props} />
    </React.Suspense>
  );
}
