"use client";

import { useState } from "react";
import {
  ChevronDown,
  Eye,
  EyeOff,
  Folder,
  Undo,
} from "lucide-react";
import { cn } from "./utils";
import { Badge } from "./Badge";
import { stepFromSnapshot, WorkflowStep } from "@/lib/scene/states";
import type { SceneSnapshot } from "@/lib/scene/types";

type Tab = "files" | "data" | "settings" | "history";

export type LeftPaneProps = {
  snapshot: SceneSnapshot;
  history: SceneSnapshot[];
  onUndo: (id: string) => void;
};

export function LeftPane({ snapshot, history, onUndo }: LeftPaneProps) {
  const [tab, setTab] = useState<Tab>("files");
  const step = stepFromSnapshot(snapshot);

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-800 bg-slate-950">
      <div className="flex h-9 shrink-0 border-b border-slate-800">
        {(["files", "data", "settings", "history"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "flex-1 font-mono text-[11px] uppercase tracking-wider transition-colors",
              tab === t
                ? "border-b-2 border-brand-cyan bg-slate-900/50 text-slate-100"
                : "text-slate-500 hover:text-slate-300",
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto bg-slate-950/60 p-4 text-slate-300">
        {tab === "files" && <FilesTab step={step} />}
        {tab === "data" && <DataTab step={step} />}
        {tab === "settings" && <SettingsTab />}
        {tab === "history" && <HistoryTab history={history} onUndo={onUndo} />}
      </div>
    </aside>
  );
}

function FilesTab({ step }: { step: WorkflowStep }) {
  return (
    <div className="space-y-4">
      <div className="font-mono text-[11px]">
        <div className="flex items-center gap-2 py-1 text-slate-500">
          <Folder className="h-3 w-3" /> project.json
        </div>

        <div>
          <div className="flex items-center gap-2 py-1 text-slate-400">
            <ChevronDown className="h-3 w-3" /> scans/
          </div>
          <div className="ml-1.5 my-1 flex flex-col gap-1 border-l border-slate-800 pl-5">
            <div className="rounded border border-slate-800 bg-slate-900 px-2 py-1 text-slate-100">
              drone_2026_05_20.las
            </div>
            <div className="px-2 py-1 text-slate-500">control_points.csv</div>
            <div className="px-2 py-1 text-slate-500">survey_notes.md</div>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 py-1 text-slate-400">
            <ChevronDown className="h-3 w-3" /> derived/
          </div>
          <div className="ml-1.5 my-1 flex flex-col gap-1 border-l border-slate-800 pl-5">
            {step >= WorkflowStep.CLEAN_RETURNS && (
              <div className="px-2 py-1 text-slate-300">cleaned_scan.foreman</div>
            )}
            {step >= WorkflowStep.FIT_WALLS && (
              <div className="px-2 py-1 text-slate-300">footprint_fit.plan</div>
            )}
            {step >= WorkflowStep.DRAFT_SITE_PLAN && (
              <div className="rounded bg-brand-shadow/20 px-2 py-1 text-brand-cyan">
                A100_site_plan.svg
              </div>
            )}
            {step < WorkflowStep.CLEAN_RETURNS && (
              <div className="px-2 py-1 text-slate-600 italic">(empty)</div>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 py-1 text-slate-400">
            <ChevronDown className="h-3 w-3" /> firm/
          </div>
          <div className="ml-1.5 my-1 flex flex-col gap-1 border-l border-slate-800 pl-5">
            <div className="px-2 py-1 text-slate-500">pacific-coast-kb.json</div>
          </div>
        </div>
      </div>

      <div className="h-px bg-slate-800" />

      <div>
        <h4 className="mb-2 font-sans text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Properties
        </h4>
        <div className="space-y-1.5 rounded border border-slate-800 bg-slate-900 p-3 font-mono text-[11px] text-slate-400">
          <Prop label="TYPE" value="LAS Point Cloud" />
          <Prop
            label="COUNT"
            value={step === WorkflowStep.RAW_SCAN ? "312,000" : "95,000"}
            highlight={step === WorkflowStep.RAW_SCAN}
          />
          <Prop label="CRS" value="EPSG:32610" />
          <Prop label="UNITS" value="Meters" />
        </div>
      </div>
    </div>
  );
}

function DataTab({ step }: { step: WorkflowStep }) {
  return (
    <div className="space-y-6">
      <div>
        <h4 className="mb-2 font-sans text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Layers & opacity
        </h4>
        <div className="space-y-2 font-mono text-[11px]">
          <LayerRow label="Ground returns" active={step === WorkflowStep.RAW_SCAN} opacity={step === WorkflowStep.RAW_SCAN ? 80 : 0} />
          <LayerRow label="Vegetation / noise" active={step === WorkflowStep.RAW_SCAN} opacity={step === WorkflowStep.RAW_SCAN ? 60 : 0} />
          <LayerRow label="Building mass" active={step < WorkflowStep.DRAFT_SITE_PLAN} opacity={step < WorkflowStep.DRAFT_SITE_PLAN ? 90 : 30} />
          <LayerRow label="Control points" active={step >= WorkflowStep.MATCH_SURVEY} opacity={step >= WorkflowStep.MATCH_SURVEY ? 100 : 0} color="text-amber-400" />
          <LayerRow label="Fitted walls" active={step >= WorkflowStep.FIT_WALLS} opacity={step >= WorkflowStep.FIT_WALLS ? 100 : 0} color="text-brand-cyan" />
          <LayerRow label="Sheet frame" active={step === WorkflowStep.DRAFT_SITE_PLAN} opacity={step === WorkflowStep.DRAFT_SITE_PLAN ? 100 : 0} />
        </div>
      </div>

      {step >= WorkflowStep.MATCH_SURVEY && (
        <div>
          <h4 className="mb-2 font-sans text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Survey match
          </h4>
          <div className="space-y-1.5 rounded border border-slate-800 bg-slate-900 p-3 font-mono text-[11px] text-slate-400">
            <Prop label="SYSTEM" value="Local Site Grid" />
            <Prop label="POINTS" value="6 matched" />
            <Prop label="RMS" value="0.043m" highlight />
            <div className="mt-2 border-t border-slate-800 pt-2">
              <Badge variant="success">Within PCA tolerance</Badge>
              <div className="mt-1 text-[10px] text-slate-500">
                R: -1.8° · T: +2.1m E, -0.7m N
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsTab() {
  const fields: { label: string; options: string[] }[] = [
    { label: "Coordinate system", options: ["EPSG:32610", "Local Site Grid"] },
    { label: "Units", options: ["Meters", "Feet (decimal)"] },
    { label: "Grid snap tolerance", options: ["0.5m / 1m", "100mm / 500mm"] },
    { label: "Wall fit tolerance", options: ["3mm (strict)", "10mm (standard)"] },
    { label: "Dimension style", options: ["AIA Standard", "ISO 129-1"] },
    { label: "Sheet template", options: ["ARCH-D (24x36)", "ANSI E (34x44)"] },
  ];

  return (
    <div className="space-y-4 font-mono text-[11px] text-slate-400">
      {fields.map((f) => (
        <div key={f.label}>
          <label className="mb-1 block font-sans text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {f.label}
          </label>
          <select className="w-full rounded border border-slate-800 bg-slate-900 px-2 py-1.5 focus:border-brand-cyan focus:outline-none">
            {f.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      ))}

      <div className="mt-6 rounded border border-slate-800 bg-slate-900 p-3 text-center">
        <span className="mb-1 block text-brand-cyan">Active firm KB</span>
        <span className="text-slate-500">Pacific Coast Architects (v3)</span>
      </div>
    </div>
  );
}

function HistoryTab({
  history,
  onUndo,
}: {
  history: SceneSnapshot[];
  onUndo: (id: string) => void;
}) {
  if (history.length === 0) {
    return <div className="text-xs text-slate-600">No accepted snapshots yet.</div>;
  }
  return (
    <div className="space-y-2">
      <h4 className="mb-2 font-sans text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        Accepted snapshots
      </h4>
      {history.map((snap, i) => {
        const isHead = i === history.length - 1;
        return (
          <div
            key={snap.id}
            className={cn(
              "flex items-start gap-2 rounded border border-slate-800 bg-slate-900 p-2",
              !isHead && "opacity-60",
            )}
          >
            <button
              onClick={() => onUndo(snap.id)}
              title="Revert to this snapshot"
              disabled={isHead}
              className={cn(
                "mt-0.5 rounded p-0.5 transition-colors",
                isHead
                  ? "cursor-default opacity-30"
                  : "hover:bg-slate-800",
              )}
            >
              <Undo className="h-3 w-3 text-slate-400" />
            </button>
            <div className="flex min-w-0 flex-col">
              <span className={cn("text-xs font-medium", isHead ? "text-brand-cyan" : "text-slate-300")}>
                {snap.description}
              </span>
              <span className="font-mono text-[9px] uppercase text-slate-500">
                {snap.mode}{snap.pointCount ? ` · ${snap.pointCount.toLocaleString()} pts` : ""}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Prop({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-600">{label}</span>
      <span className={cn(highlight ? "text-brand-cyan" : "text-slate-300")}>{value}</span>
    </div>
  );
}

function LayerRow({
  label,
  active,
  color = "text-slate-300",
  opacity,
}: {
  label: string;
  active: boolean;
  color?: string;
  opacity: number;
}) {
  return (
    <div className={cn("rounded p-1.5", active ? "opacity-100" : "opacity-40")}>
      <div className="flex items-center gap-2">
        {active ? (
          <Eye className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        ) : (
          <EyeOff className="h-3.5 w-3.5 shrink-0 text-slate-700" />
        )}
        <span className={cn(active ? color : "text-slate-500")}>{label}</span>
        <span className="ml-auto text-[9px] text-slate-600">{opacity}%</span>
      </div>
      <div className="mt-1 h-1 w-full rounded-full bg-slate-800">
        <div
          className={cn("h-1 rounded-full transition-all", active ? "bg-slate-400" : "bg-slate-700")}
          style={{ width: `${opacity}%` }}
        />
      </div>
    </div>
  );
}
