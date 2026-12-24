"use client";

import { MotionConfig } from "motion/react";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingFeatureShowcase } from "@/components/landing/LandingFeatureShowcase";
import { LandingPricing } from "@/components/landing/LandingPricing";
import { LandingFaqAndFooter } from "@/components/landing/LandingFaqAndFooter";

export interface ModernLandingViewProps {
  user?: {
    id: string;
    nama: string;
    username: string;
    role: string;
  } | null;
}

export function ModernLandingView({ user = null }: ModernLandingViewProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-[#F8FAFD] text-slate-900 selection:bg-blue-600 selection:text-white font-sans antialiased relative">
        <LandingNavbar user={user} />
        <main>
          <LandingHero />
          <LandingFeatureShowcase />
          <LandingPricing />
          <LandingFaqAndFooter />
        </main>
      </div>
    </MotionConfig>
  );
}
