"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { cn } from "./utils";
import type { AffectedItem } from "@/lib/scene/types";

export type DiffProps = {
  toolName: string;
  summary: string;
  affected: AffectedItem[];
  before: { label: string; preview: React.ReactNode };
  after: { label: string; preview: React.ReactNode };
  onAccept: () => void;
  onReject: () => void;
  context?: "inline" | "overlay";
  /** Stack before/after vertically (for very narrow containers, e.g. ~360px). */
  compact?: boolean;
};

export function Diff({
  toolName,
  summary,
  affected,
  before,
  after,
  onAccept,
  onReject,
  context = "inline",
  compact = false,
}: DiffProps) {
  const [expanded, setExpanded] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        handleAccept();
      }
      if (e.key === "Escape") {
        e.preventDefault();
        onReject();
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onAccept, onReject]);

  function handleAccept() {
    setFlash(true);
    setTimeout(() => {
      onAccept();
    }, 200);
  }

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border bg-slate-900 text-slate-100 transition-colors",
        flash
          ? "border-brand-cyan ring-1 ring-brand-cyan"
          : "border-slate-800",
        context === "overlay" ? "mx-auto w-full max-w-5xl" : "w-full",
      )}
    >
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950/60 px-3">
        <span className="font-mono text-[11px] font-medium text-slate-300">
          {">"} {toolName}
        </span>
        <Badge variant="brand">PREVIEW</Badge>
      </div>

      <div
        className={cn(
          "bg-[#020617]",
          compact
            ? "grid grid-cols-1 divide-y divide-slate-800 h-[260px]"
            : cn(
                "grid grid-cols-2 divide-x divide-slate-800",
                context === "overlay" ? "h-[440px]" : "h-[160px]",
              ),
        )}
      >
        <div className="relative flex flex-col">
          <div className="absolute left-2 top-2 z-10 rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 backdrop-blur">
            {before.label}
          </div>
          <div className="relative flex-1 overflow-hidden">{before.preview}</div>
        </div>
        <div className="relative flex flex-col">
          <div className="absolute left-2 top-2 z-10 rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] text-brand-cyan backdrop-blur">
            {after.label}
          </div>
          <div className="relative flex-1 overflow-hidden">{after.preview}</div>
        </div>
      </div>

      <div className="border-b border-slate-800 bg-slate-900 px-3 py-2.5">
        <p className={cn("font-medium text-slate-200", context === "overlay" ? "text-sm" : "text-xs")}>
          {summary}
        </p>
      </div>

      <div className="border-b border-slate-800 bg-slate-900/60">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-slate-800/40"
        >
          <div className="flex items-center gap-2">
            {expanded ? (
              <ChevronDown className="h-3 w-3 text-slate-400" />
            ) : (
              <ChevronRight className="h-3 w-3 text-slate-400" />
            )}
            <span className="text-[11px] font-medium text-slate-400">
              {affected.length} affected {affected.length === 1 ? "item" : "items"}
            </span>
          </div>
        </button>
        {expanded && (
          <div className="flex flex-col gap-1.5 px-3 pb-3 pt-1">
            {affected.map((item) => (
              <div key={item.id} className="flex items-start gap-2 text-[11px]">
                <span className="shrink-0 select-all font-mono text-slate-500">{item.id}</span>
                <Badge variant="brand" className="shrink-0 text-[9px]">
                  {item.kind}
                </Badge>
                <span className="line-clamp-1 text-slate-400">{item.detail}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between bg-slate-900 p-3 text-xs">
        <Button variant="outline" size="sm" onClick={onReject}>
          Reject
        </Button>
        <div className="flex items-center gap-3">
          <span className="hidden font-mono text-[10px] text-slate-500 sm:inline">
            Cmd+Enter to accept
          </span>
          <Button variant="brand" size="sm" onClick={handleAccept}>
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
}
