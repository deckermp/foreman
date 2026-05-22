"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CircleDashed,
  Play,
  X,
  XCircle,
  Loader2,
} from "lucide-react";
import { Badge } from "@/lib/ui/Badge";
import { Button } from "@/lib/ui/Button";
import { cn } from "@/lib/ui/utils";
import type { CaseResult } from "@/lib/eval/types";

type CaseMeta = { id: string; name: string; description: string };
type Status = "idle" | "running" | "passed" | "failed";

export default function EvalPage() {
  const [meta, setMeta] = useState<CaseMeta[]>([]);
  const [results, setResults] = useState<Record<string, CaseResult>>({});
  const [running, setRunning] = useState(false);
  const [openTraceId, setOpenTraceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/eval/run", { method: "GET" })
      .then((r) => r.json())
      .then((d: { cases: CaseMeta[] }) => setMeta(d.cases))
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const runAll = useCallback(
    async (ids?: string[]) => {
      if (running) return;
      setRunning(true);
      setError(null);
      // Mark targets as running; preserve unrelated prior results.
      const targets = ids ?? meta.map((m) => m.id);
      setResults((prev) => {
        const next = { ...prev };
        for (const id of targets) delete next[id];
        return next;
      });
      try {
        const res = await fetch("/api/eval/run", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(ids ? { caseIds: ids } : {}),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error ?? `eval/run ${res.status}`);
        }
        const data = (await res.json()) as { results: CaseResult[] };
        setResults((prev) => {
          const next = { ...prev };
          for (const r of data.results) next[r.caseId] = r;
          return next;
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setRunning(false);
      }
    },
    [meta, running],
  );

  const tally = useMemo(() => {
    const total = meta.length;
    const done = Object.values(results);
    const passed = done.filter((r) => r.passed).length;
    const failed = done.filter((r) => !r.passed).length;
    return { total, passed, failed, done: done.length };
  }, [meta, results]);

  const openTrace = openTraceId ? results[openTraceId] : null;

  return (
    <div className="dark flex min-h-dvh w-dvw flex-col bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950 px-4">
        <div className="flex items-center gap-3">
          <div className="h-4 w-4 rounded-sm bg-brand-cyan" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
            Foreman · Eval Harness
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <Badge variant="muted">
            <span className="tabular-nums">
              {tally.done}/{tally.total} run
            </span>
          </Badge>
          <Badge variant="success">
            <CheckCircle2 className="h-2.5 w-2.5" />
            <span className="tabular-nums">{tally.passed} pass</span>
          </Badge>
          <Badge variant={tally.failed > 0 ? "warning" : "muted"}>
            <XCircle className="h-2.5 w-2.5" />
            <span className="tabular-nums">{tally.failed} fail</span>
          </Badge>
          <Button
            variant="brand"
            size="sm"
            onClick={() => runAll()}
            disabled={running || meta.length === 0}
          >
            {running ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Running…
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Run all
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Sub-explainer */}
      <div className="border-b border-slate-800 bg-slate-900/40 px-4 py-3">
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          Five cases · three scorer kinds (
          <span className="font-mono text-brand-cyan">structural</span>,{" "}
          <span className="font-mono text-brand-cyan">llm-judge</span>,{" "}
          <span className="font-mono text-brand-cyan">trace</span>) ·
          parallelized in one POST. The shape generalises to N cases gating every deploy;
          today it gates exactly the workflow the demo exercises.
        </p>
      </div>

      {error && (
        <div className="m-4 rounded border border-red-500/40 bg-red-500/10 px-3 py-2 font-mono text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Cards grid */}
      <main className="grid flex-1 gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
        {meta.length === 0 && !error && (
          <div className="col-span-full px-4 py-12 text-center font-mono text-xs text-slate-500">
            loading cases…
          </div>
        )}
        {meta.map((m) => {
          const r = results[m.id];
          const status: Status = running && !r ? "running" : r ? (r.passed ? "passed" : "failed") : "idle";
          return (
            <CaseCard
              key={m.id}
              meta={m}
              result={r}
              status={status}
              onRun={() => runAll([m.id])}
              onOpenTrace={() => setOpenTraceId(m.id)}
            />
          );
        })}
      </main>

      {/* Trace drawer */}
      {openTrace && (
        <TraceDrawer
          result={openTrace}
          onClose={() => setOpenTraceId(null)}
        />
      )}
    </div>
  );
}

function CaseCard({
  meta,
  result,
  status,
  onRun,
  onOpenTrace,
}: {
  meta: CaseMeta;
  result: CaseResult | undefined;
  status: Status;
  onRun: () => void;
  onOpenTrace: () => void;
}) {
  const statusColor =
    status === "passed"
      ? "border-emerald-500/40 bg-emerald-500/5"
      : status === "failed"
      ? "border-red-500/40 bg-red-500/5"
      : status === "running"
      ? "border-brand-cyan/40 bg-brand-cyan/5"
      : "border-slate-800 bg-slate-900/40";

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-lg border p-4 transition-colors",
        statusColor,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            {meta.id}
          </span>
          <h3 className="font-display text-sm font-semibold text-slate-100">
            {meta.name}
          </h3>
        </div>
        <StatusBadge status={status} />
      </div>

      <p className="line-clamp-3 text-xs leading-relaxed text-slate-400">
        {meta.description}
      </p>

      {/* Tool calls */}
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-600">
          Tool calls
        </span>
        {status === "running" && <Skeleton lines={2} />}
        {status !== "running" && result && result.trace.toolCalls.length === 0 && (
          <span className="font-mono text-[11px] text-slate-600">
            (none — deterministic case)
          </span>
        )}
        {status !== "running" &&
          result?.trace.toolCalls.map((c, i) => (
            <div
              key={i}
              className={cn(
                "flex items-center gap-2 rounded border px-2 py-1 font-mono text-[11px]",
                c.ok
                  ? "border-slate-800 bg-slate-900/60 text-slate-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-200",
              )}
            >
              {c.ok ? (
                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
              ) : (
                <XCircle className="h-3 w-3 text-amber-400" />
              )}
              <span className="text-brand-cyan">{c.name}</span>
              {!c.ok && (
                <span className="truncate text-amber-200/80">{c.error}</span>
              )}
            </div>
          ))}
      </div>

      {/* Scores */}
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-600">
          Scores
        </span>
        {status === "running" && <Skeleton lines={1} />}
        {status !== "running" &&
          result?.scores.map((s, i) => (
            <div
              key={i}
              className={cn(
                "flex items-start gap-2 rounded border px-2 py-1 font-mono text-[11px]",
                s.passed
                  ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-200"
                  : "border-red-500/30 bg-red-500/5 text-red-200",
              )}
            >
              {s.passed ? (
                <CheckCircle2 className="mt-px h-3 w-3 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-px h-3 w-3 shrink-0 text-red-400" />
              )}
              <span className="font-semibold text-slate-200">{s.name}</span>
              <span className="text-slate-400 break-words">{s.detail}</span>
            </div>
          ))}
      </div>

      {/* Footer actions */}
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <span className="font-mono text-[10px] text-slate-600">
          {result ? `${result.trace.durationMs}ms` : ""}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-[11px]"
            onClick={onRun}
            disabled={status === "running"}
          >
            <Play className="h-3 w-3" /> Run
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[11px]"
            onClick={onOpenTrace}
            disabled={!result}
          >
            View trace
          </Button>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  if (status === "passed")
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-2.5 w-2.5" /> pass
      </Badge>
    );
  if (status === "failed")
    return (
      <Badge variant="warning">
        <XCircle className="h-2.5 w-2.5" /> fail
      </Badge>
    );
  if (status === "running")
    return (
      <Badge variant="brand">
        <Loader2 className="h-2.5 w-2.5 animate-spin" /> running
      </Badge>
    );
  return (
    <Badge variant="muted">
      <CircleDashed className="h-2.5 w-2.5" /> idle
    </Badge>
  );
}

function Skeleton({ lines }: { lines: number }) {
  return (
    <div className="flex flex-col gap-1">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-5 animate-pulse rounded border border-slate-800 bg-slate-900/60"
        />
      ))}
    </div>
  );
}

function TraceDrawer({
  result,
  onClose,
}: {
  result: CaseResult;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex">
      <div
        className="flex-1 bg-slate-950/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <aside className="flex h-full w-full max-w-2xl flex-col border-l border-slate-800 bg-slate-950">
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800 px-4">
          <div className="flex flex-col">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Trace · {result.caseId}
            </span>
            <span className="font-display text-sm text-slate-100">
              {result.caseName}
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-900 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <pre className="whitespace-pre-wrap break-words rounded border border-slate-800 bg-slate-900/60 p-3 font-mono text-[11px] leading-relaxed text-slate-300">
            {JSON.stringify(result.trace, null, 2)}
          </pre>
        </div>
      </aside>
    </div>
  );
}
