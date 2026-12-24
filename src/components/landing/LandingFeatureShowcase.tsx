"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, Check, GraduationCap, UserCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  AnimatedTabPanel,
  AnimatedTabs,
  MotionEffect,
  SlidingNumber,
} from "@/components/motion/animate-primitives";
import {
  LANDING_FEATURE_PILLARS,
  LANDING_METRICS,
  ROLE_WORKFLOWS,
  type RoleWorkflowItem,
} from "./landing-data";

const ROLE_TAB_ITEMS = [
  {
    id: "guru",
    label: "Guru Pengampu",
    icon: <GraduationCap className="size-4 text-blue-600" />,
  },
  {
    id: "siswa",
    label: "Siswa (Portal & CBT)",
    icon: <UserCheck className="size-4 text-blue-600" />,
  },
  {
    id: "sekolah",
    label: "Sekolah & Pimpinan",
    icon: <Building2 className="size-4 text-blue-600" />,
  },
];

export function LandingFeatureShowcase() {
  const reduceMotion = useReducedMotion();
  const [activeRoleId, setActiveRoleId] =
    React.useState<RoleWorkflowItem["id"]>("guru");

  const activeWorkflow =
    ROLE_WORKFLOWS.find((w) => w.id === activeRoleId) || ROLE_WORKFLOWS[0];

  return (
    <>
      {/* Strip Metrik Nyata */}
      <section className="bg-[#2563EB] text-white py-8 sm:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-0 md:divide-x md:divide-white/20 items-center text-center">
            {LANDING_METRICS.map((metric) => (
              <div key={metric.label} className="px-3">
                <div className="text-3xl sm:text-4xl font-bold tracking-tight">
                  <SlidingNumber
                    value={metric.value}
                    prefix={metric.prefix}
                    suffix={metric.suffix}
                  />
                </div>
                <p className="text-[13px] sm:text-sm font-medium text-blue-100 mt-1">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Pilar Fitur Utama */}
      <section
        id="fitur"
        className="py-14 sm:py-20 bg-white border-b border-slate-200/70 scroll-mt-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <MotionEffect className="max-w-2xl text-left space-y-3">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-600 block">
              Fitur Utama
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
              Dibangun untuk Pekerjaan Nyata di Ruang Kelas
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Setiap menu fokus menyelesaikan rutinitas harian guru dan siswa
              tanpa tampilan rumit yang memperlambat kerja dari HP.
            </p>
          </MotionEffect>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {LANDING_FEATURE_PILLARS.map((pillar, idx) => (
              <MotionEffect key={pillar.id} delay={idx * 0.08} once={false}>
                <motion.div
                  whileHover={reduceMotion ? undefined : { y: -4 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className="h-full rounded-2xl border border-slate-200 bg-slate-50/50 p-6 flex flex-col justify-between transition-colors hover:bg-white hover:border-slate-300"
                >
                  <div>
                    <div className="size-16 mb-5">
                      <Image
                        src={pillar.image}
                        alt={pillar.imageAlt}
                        width={64}
                        height={64}
                        unoptimized
                        className="size-full object-contain"
                      />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>

                  <ul className="mt-5 pt-4 border-t border-slate-200/80 space-y-2 text-sm text-slate-700">
                    {pillar.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </MotionEffect>
            ))}
          </div>
        </div>
      </section>

      {/* Alur Kerja Interaktif dengan Tabs Meluncur ala Animate UI */}
      <section
        id="alur-kerja"
        className="py-14 sm:py-20 bg-[#F8FAFD] border-b border-slate-200/70 scroll-mt-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <MotionEffect className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl text-left space-y-2.5">
              <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-600 block">
                Alur Kerja per Peran
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
                Pilih Peran Anda untuk Melihat Cara Kerjanya
              </h2>
            </div>

            <AnimatedTabs
              items={ROLE_TAB_ITEMS}
              activeId={activeRoleId}
              onChange={(id) => setActiveRoleId(id as RoleWorkflowItem["id"])}
              layoutId="landing-role-tabs"
            />
          </MotionEffect>

          <AnimatedTabPanel activeKey={activeWorkflow.id}>
            <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-2xs">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                <div className="lg:col-span-7 space-y-6 text-left">
                  <div className="space-y-2">
                    <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
                      {activeWorkflow.headline}
                    </h3>
                    <p className="text-base text-slate-600 leading-relaxed">
                      {activeWorkflow.summary}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {activeWorkflow.steps.map((s) => (
                      <div
                        key={s.step}
                        className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4"
                      >
                        <span className="num inline-flex size-8 items-center justify-center rounded-lg bg-blue-600 text-white text-xs font-bold shrink-0">
                          {s.step}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-base font-semibold text-slate-900">
                            {s.title}
                          </h4>
                          <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                            {s.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <motion.div
                      whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                      className="inline-block"
                    >
                      <Link
                        href={activeWorkflow.ctaHref}
                        className="inline-flex items-center gap-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 text-sm font-semibold transition-colors min-h-[44px]"
                      >
                        <span>{activeWorkflow.ctaLabel}</span>
                        <ArrowRight className="size-4" />
                      </Link>
                    </motion.div>
                  </div>
                </div>

                {/* Kartu Pratinjau Simulasi Bersih */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <span className="text-base font-bold text-slate-900">
                        {activeWorkflow.previewTitle}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold whitespace-nowrap">
                        {activeWorkflow.previewBadge}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {activeWorkflow.previewRows.map((row) => {
                        const badgeTone =
                          row.tone === "emerald"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : row.tone === "blue"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-white text-slate-700 border-slate-200";
                        return (
                          <div
                            key={row.label}
                            className="rounded-xl bg-white border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <span className="text-sm font-medium text-slate-700">
                              {row.label}
                            </span>
                            <span
                              className={`num px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${badgeTone}`}
                            >
                              {row.value}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </AnimatedTabPanel>
        </div>
      </section>
    </>
  );
}
