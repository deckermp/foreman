"use client";

import { useState } from "react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { cn } from "./utils";
import type { Plan, PlanStep } from "@/lib/agent/plan-types";

export type PlanCardProps = {
  plan: Plan;
  /** Called when the user clicks "Approve & execute". Pass the (possibly edited) plan. */
  onApprove: (plan: Plan) => void;
  /** Called when the user clicks "Reject". */
  onReject: () => void;
};

export function PlanCard({ plan, onApprove, onReject }: PlanCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => JSON.stringify(plan, null, 2));
  const [parseError, setParseError] = useState<string | null>(null);

  function handleApprove() {
    if (!editing) {
      onApprove(plan);
      return;
    }
    try {
      const parsed = JSON.parse(draft) as Plan;
      if (!parsed || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
        setParseError("Plan must have a non-empty `steps` array.");
        return;
      }
      setParseError(null);
      onApprove(parsed);
    } catch (e) {
      setParseError(e instanceof Error ? e.message : String(e));
    }
  }

  function toggleEdit() {
    setEditing((v) => {
      if (!v) {
        setDraft(JSON.stringify(plan, null, 2));
        setParseError(null);
      }
      return !v;
    });
  }

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-lg border border-slate-800 bg-slate-900 text-slate-100">
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950/60 px-3">
        <span className="font-mono text-[11px] font-medium text-slate-300">
          {">"} propose_plan
        </span>
        <Badge variant="brand">PLAN PROPOSED</Badge>
      </div>

      {!editing && (
        <ol className="flex flex-col divide-y divide-slate-800 bg-slate-950/40">
          {plan.steps.map((step) => (
            <PlanStepRow key={step.index} step={step} />
          ))}
        </ol>
      )}

      {editing && (
        <div className="flex flex-col gap-2 bg-slate-950/40 p-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Edit plan JSON
          </span>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            spellCheck={false}
            rows={Math.max(8, Math.min(24, draft.split("\n").length))}
            className="w-full resize-y rounded border border-slate-800 bg-slate-950 px-2 py-2 font-mono text-[11px] leading-relaxed text-slate-200 focus:border-brand-cyan focus:outline-none focus:ring-1 focus:ring-brand-cyan/40"
          />
          {parseError && (
            <div className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-mono text-[10px] text-amber-200">
              {parseError}
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 bg-slate-900 p-3 text-xs">
        <Button variant="outline" size="sm" onClick={onReject}>
          Reject
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleEdit}
            className="text-slate-300"
          >
            {editing ? "Cancel edit" : "Edit plan"}
          </Button>
          <Button variant="brand" size="sm" onClick={handleApprove}>
            Approve & execute
          </Button>
        </div>
      </div>
    </div>
  );
}

function PlanStepRow({ step }: { step: PlanStep }) {
  const argsString = formatArgs(step.args);
  return (
    <li className="flex items-start gap-3 px-3 py-2.5">
      <span
        className={cn(
          "shrink-0 select-none font-mono text-[12px] font-semibold text-brand-cyan",
          "w-5 text-right",
        )}
      >
        {step.index}.
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-mono text-[12px] font-medium text-slate-200">
            {step.tool}
          </span>
          {argsString && (
            <span className="font-mono text-[10px] text-slate-400">
              {argsString}
            </span>
          )}
        </div>
        <p className="text-[12px] italic leading-snug text-slate-300">
          {step.rationale}
        </p>
      </div>
    </li>
  );
}

function formatArgs(args: Record<string, unknown> | undefined | null): string {
  if (!args) return "";
  const entries = Object.entries(args);
  if (entries.length === 0) return "";
  try {
    return JSON.stringify(args);
  } catch {
    return entries.map(([k, v]) => `${k}=${String(v)}`).join(", ");
  }
}
