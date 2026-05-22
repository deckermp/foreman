"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bug,
  Crosshair,
  Maximize2,
  RotateCcw,
  Settings2,
  Share2,
} from "lucide-react";
import { Viewer } from "@/lib/scene/Viewer";
import { Chat } from "@/lib/ui/Chat";
import { LeftPane } from "@/lib/ui/LeftPane";
import { Badge } from "@/lib/ui/Badge";
import { Button } from "@/lib/ui/Button";
import { RevitChrome } from "@/lib/ui/RevitChrome";
import { cn } from "@/lib/ui/utils";
import { logDebugBanner } from "@/lib/ui/debug-console";
import { STEPS, WorkflowStep, initialSnapshot, stepFromSnapshot } from "@/lib/scene/states";
import type { SceneSnapshot } from "@/lib/scene/types";
import type { AgentMode } from "@/lib/agent/loop";

type View = "foreman" | "revit";

export default function DemoPage() {
  const [history, setHistory] = useState<SceneSnapshot[]>([initialSnapshot]);
  const [view, setView] = useState<View>("foreman");
  const [mode, setMode] = useState<AgentMode>("standard");
  const [debug, setDebug] = useState<boolean>(false);
  const current = history[history.length - 1];
  const step = stepFromSnapshot(current);

  // Seed debug from ?debug=1 once on mount, then let the toggle own it.
  useEffect(() => {
    const initial =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("debug") === "1";
    setDebug(initial);
    logDebugBanner(initial);
  }, []);

  function toggleDebug() {
    setDebug((d) => {
      const next = !d;
      logDebugBanner(next);
      return next;
    });
  }

  function handleUndo(snapshotId: string) {
    const idx = history.findIndex((s) => s.id === snapshotId);
    if (idx === -1) return;
    setHistory(history.slice(0, idx + 1));
  }

  function handleAcceptDiff(snap: SceneSnapshot) {
    setHistory((h) => [...h, snap]);
  }

  function handleRejectDiff() {
    // No state change on reject — the diff just disappears from the chat.
  }

  const showSheetPath = step >= WorkflowStep.DRAFT_SITE_PLAN;

  return (
    <div className="dark flex h-dvh w-dvw flex-col bg-slate-950 text-slate-100">
      {/* Top bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950 px-4">
        <div className="flex items-center gap-3">
          <div className="h-4 w-4 rounded-sm bg-logo-gradient" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
            Pacific Coast Architects / Site Survey 2026-05-20
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
          <span>scans/drone_2026_05_20.las</span>
          {showSheetPath && (
            <>
              <ArrowRight className="h-3 w-3 text-slate-600" />
              <span className="text-brand-cyan">site/A100.plan</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <ViewToggle view={view} setView={setView} />
          <ModeToggle mode={mode} setMode={setMode} />
          <DebugToggle debug={debug} onToggle={toggleDebug} />
          <Badge variant="muted">
            <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            PCA · v3
          </Badge>
          <span className="uppercase tracking-wider text-slate-500">Synced</span>
          <button className="text-slate-400 transition-colors hover:text-slate-100">
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Body */}
      {view === "revit" ? (
        <div className="min-h-0 flex-1">
          <RevitChrome
            sidePanel={
              <Chat
                currentSnapshot={current}
                history={history}
                onAcceptDiff={handleAcceptDiff}
                onRejectDiff={handleRejectDiff}
                mode={mode}
                debug={debug}
                headerSubtitle="for Revit"
                inputPlaceholder="Ask Foreman inside Revit…"
                compactDiff
              />
            }
          />
        </div>
      ) : (
      <div className="flex min-h-0 flex-1">
        {/* Left pane */}
        <div className="w-[320px] shrink-0">
          <LeftPane snapshot={current} history={history} onUndo={handleUndo} />
        </div>

        {/* Center editor */}
        <main className="flex min-w-[640px] flex-1 flex-col overflow-hidden bg-[#020617]">
          {/* Editor sub-header */}
          <div className="flex h-10 shrink-0 items-center justify-between border-b border-slate-800 bg-[#060b19] px-4">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Editor
              </span>
              <div className="flex items-center rounded border border-slate-800 bg-slate-900 p-0.5">
                {STEPS.map((s, idx) => (
                  <span
                    key={s.id}
                    className={cn(
                      "whitespace-nowrap rounded-sm px-2 py-1 font-mono text-[10px] uppercase",
                      step === s.id
                        ? "bg-slate-800 text-brand-cyan"
                        : "text-slate-500",
                    )}
                  >
                    {idx + 1}. {s.short}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" className="h-7 px-2 text-[10px] font-mono uppercase text-slate-400">
                <RotateCcw className="h-3 w-3" /> Reset
              </Button>
              <Button variant="ghost" size="sm" className="h-7 px-2 text-[10px] font-mono uppercase text-slate-400">
                <Maximize2 className="h-3 w-3" /> Fit
              </Button>
              <Button variant="ghost" size="sm" className="h-7 px-2 text-[10px] font-mono uppercase text-slate-400">
                <Crosshair className="h-3 w-3" /> Survey
              </Button>
              <Button variant="ghost" size="sm" className="h-7 px-2 text-[10px] font-mono uppercase text-slate-400">
                <Share2 className="h-3 w-3" /> Export
              </Button>
            </div>
          </div>

          {/* Canvas */}
          <div className="relative flex-1">
            <Viewer snapshot={current} />

            {/* HUD overlay (bottom-left) */}
            <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1 font-mono text-[10px] text-slate-400">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">MODE</span>
                <span className="rounded bg-slate-900/80 px-1.5 py-0.5 text-slate-200 backdrop-blur">
                  {STEPS[step].short}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">PTS</span>
                <span className="rounded bg-slate-900/80 px-1.5 py-0.5 text-slate-200 backdrop-blur tabular-nums">
                  {(current.pointCount ?? 0).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">AXIS</span>
                <span className="flex gap-1 rounded bg-slate-900/80 px-1.5 py-0.5 backdrop-blur">
                  <span className="font-bold text-red-400">X</span>
                  <span className="font-bold text-emerald-400">Y</span>
                  <span className="font-bold text-brand-cyan">Z</span>
                </span>
              </div>
            </div>

            {/* HUD overlay (bottom-right) */}
            <div className="pointer-events-none absolute bottom-3 right-3 flex flex-col items-end gap-1 font-mono text-[10px] text-slate-400">
              <span className="rounded bg-slate-900/80 px-1.5 py-0.5 text-slate-300 backdrop-blur">
                drone_2026_05_20.las
              </span>
              <span className="rounded bg-slate-900/80 px-1.5 py-0.5 text-slate-500 backdrop-blur">
                EPSG:32610 · meters
              </span>
            </div>
          </div>
        </main>

        {/* Right pane */}
        <div className="w-[400px] shrink-0 border-l border-slate-800">
          <Chat
            currentSnapshot={current}
            history={history}
            onAcceptDiff={handleAcceptDiff}
            onRejectDiff={handleRejectDiff}
            mode={mode}
            debug={debug}
          />
        </div>
      </div>
      )}
    </div>
  );
}

function DebugToggle({
  debug,
  onToggle,
}: {
  debug: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={
        debug
          ? "Debug streaming ON — Anthropic round-trips logged to browser console"
          : "Enable debug streaming (?debug=1)"
      }
      className={cn(
        "flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors",
        debug
          ? "border-cyan-400/40 bg-cyan-900/40 text-cyan-200"
          : "border-slate-800 bg-slate-900 text-slate-500 hover:text-slate-300",
      )}
    >
      <Bug className="h-3 w-3" />
      Debug
    </button>
  );
}

function ModeToggle({
  mode,
  setMode,
}: {
  mode: AgentMode;
  setMode: (m: AgentMode) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Mode"
      className="flex items-center rounded border border-slate-800 bg-slate-900 p-0.5 font-mono text-[10px] uppercase tracking-wider"
    >
      <span className="px-1.5 text-slate-500">Mode</span>
      {(["standard", "plan", "teach"] as const).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => setMode(m)}
          className={cn(
            "rounded-sm px-2 py-0.5 transition-colors",
            mode === m
              ? "bg-slate-800 text-brand-cyan"
              : "text-slate-500 hover:text-slate-300",
          )}
        >
          {m}
        </button>
      ))}
    </div>
  );
}

function ViewToggle({
  view,
  setView,
}: {
  view: View;
  setView: (v: View) => void;
}) {
  return (
    <div
      role="group"
      aria-label="View"
      className="flex items-center rounded border border-slate-800 bg-slate-900 p-0.5 font-mono text-[10px] uppercase tracking-wider"
    >
      <span className="px-1.5 text-slate-500">View</span>
      <button
        onClick={() => setView("foreman")}
        className={cn(
          "rounded-sm px-2 py-0.5 transition-colors",
          view === "foreman"
            ? "bg-slate-800 text-brand-cyan"
            : "text-slate-500 hover:text-slate-300",
        )}
      >
        Foreman
      </button>
      <button
        onClick={() => setView("revit")}
        className={cn(
          "rounded-sm px-2 py-0.5 transition-colors",
          view === "revit"
            ? "bg-slate-800 text-brand-cyan"
            : "text-slate-500 hover:text-slate-300",
        )}
      >
        Revit Side Panel
      </button>
    </div>
  );
}
