import * as React from "react";
import { cn } from "./utils";

type Variant = "default" | "outline" | "brand" | "success" | "warning" | "muted";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: Variant;
}

const variantStyles: Record<Variant, string> = {
  default: "bg-slate-900 text-slate-50 border-transparent dark:bg-slate-50 dark:text-slate-900",
  outline: "border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300",
  brand: "border-brand-cyan/30 bg-brand-cyan/10 text-brand-cyan",
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  muted: "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400",
};

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide",
        variantStyles[variant],
        className,
      )}
      {...props}
    />
  );
}
