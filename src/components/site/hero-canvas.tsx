"use client";

import dynamic from "next/dynamic";

const HeroVisual = dynamic(() => import("@/components/site/hero-visual"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-40 w-40 rounded-full border border-electric-400/20 bg-electric-500/5 blur-sm" />
    </div>
  ),
});

export function HeroCanvas({ className }: { className?: string }) {
  return <HeroVisual className={className} />;
}
