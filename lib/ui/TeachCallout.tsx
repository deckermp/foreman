"use client";

import type { ReactNode } from "react";
import { cn } from "./utils";

export type TeachCalloutVariant = "pre" | "post";

const variantStyles: Record<
  TeachCalloutVariant,
  { border: string; header: string; label: string }
> = {
  pre: {
    border: "border-l-amber-400",
    header: "text-amber-300",
    label: "WHY THIS MATTERS",
  },
  post: {
    border: "border-l-cyan-400",
    header: "text-cyan-300",
    label: "WHAT JUST CHANGED",
  },
};

export function TeachCallout({
  variant,
  children,
}: {
  variant: TeachCalloutVariant;
  children: ReactNode;
}) {
  const v = variantStyles[variant];
  return (
    <div
      className={cn(
        "my-1 rounded-r-md border-l-2 bg-slate-900/40 px-3 py-2",
        v.border,
      )}
    >
      <div
        className={cn(
          "mb-1 font-mono text-[10px] uppercase tracking-wider",
          v.header,
        )}
      >
        {v.label}
      </div>
      <div className="text-sm leading-relaxed text-slate-200">{children}</div>
    </div>
  );
}
