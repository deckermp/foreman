"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  CornerDownRight,
  LayoutGrid,
  Map as MapIcon,
  Play,
  Settings,
} from "lucide-react";
import { cn } from "./utils";
import { Badge } from "./Badge";
import { Diff } from "./Diff";
import { PlanCard } from "./PlanCard";
import { TeachCallout, type TeachCalloutVariant } from "./TeachCallout";
import { autoLinkGlossary } from "./Glossary";
import { logDebugTrace } from "./debug-console";
import type { Plan } from "@/lib/agent/plan-types";
import type { AgentMode } from "@/lib/agent/loop";
import type { DebugTrace } from "@/lib/agent/debug-types";
import type { SceneMode, SceneSnapshot } from "@/lib/scene/types";

function parseTeachPrefix(text: string): {
  variant: TeachCalloutVariant | null;
  body: string;
} {
  const trimmed = text.trimStart();
  const preMatch = /^\[TEACH-PRE\]\s*/i.exec(trimmed);
  if (preMatch) return { variant: "pre", body: trimmed.slice(preMatch[0].length) };
  const postMatch = /^\[TEACH-POST\]\s*/i.exec(trimmed);
  if (postMatch) return { variant: "post", body: trimmed.slice(postMatch[0].length) };
  return { variant: null, body: text };
}

function renderAssistantText(text: string, mode: AgentMode | undefined) {
  const { variant, body } = parseTeachPrefix(text);
  const linked = autoLinkGlossary(body);
  if (variant && mode === "teach") {
    return <TeachCallout variant={variant}>{linked}</TeachCallout>;
  }
  return <p className="text-sm leading-relaxed text-slate-200">{linked}</p>;
}

type TextBlock = { type: "text"; text: string };
type ToolUseBlock = {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
};
type ToolResultBlock = {
  type: "tool_result";
  tool_use_id: string;
  content: string;
  is_error?: boolean;
};
type ContentBlock = TextBlock | ToolUseBlock | ToolResultBlock;

type Message = {
  role: "user" | "assistant";
  content: string | ContentBlock[];
};

type ToolDiffPayload = {
  before: { id: string; description: string; pointCount?: number; mode: SceneMode };
  after: { id: string; description: string; pointCount?: number; mode: SceneMode; data?: unknown };
  summary: string;
  affected: { id: string; kind: string; detail: string }[];
};

type ParsedToolResult =
  | { ok: true; diff: ToolDiffPayload }
  | { ok: true; plan: Plan }
  | { ok: false; error: string }
  | null;

/**
 * Suggestions update with the current snapshot so the user always has a
 * one-click next step. First entry is the natural workflow advance; the
 * second is an "explain" prompt that doesn't mutate state.
 */
function suggestionsFor(snapshot: SceneSnapshot): string[] {
  if (snapshot.mode === "3d_points") {
    // Raw scan vs cleaned: pointCount is the discriminator
    if ((snapshot.pointCount ?? Infinity) > 120_000) {
      return [
        "Clean the point cloud",
        "What is in this scan?",
      ];
    }
    return [
      "Fit the exterior walls",
      "Why drop those returns?",
    ];
  }
  if (snapshot.mode === "2d_plan") {
    return [
      "Dimension the exterior per PCA standards",
      "Walk me through the fit",
    ];
  }
  if (snapshot.mode === "sheet") {
    return [
      "Explain what's on this sheet",
      "What would the interior dim chain look like?",
    ];
  }
  return ["Clean the point cloud"];
}

function asBlocks(content: Message["content"]): ContentBlock[] {
  if (typeof content === "string") return [{ type: "text", text: content }];
  return content;
}

function parseToolResult(raw: string): ParsedToolResult {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      if (parsed.ok === true && parsed.diff) {
        return parsed as { ok: true; diff: ToolDiffPayload };
      }
      if (parsed.ok === true && parsed.plan) {
        return parsed as { ok: true; plan: Plan };
      }
      if (parsed.ok === false && typeof parsed.error === "string") {
        return parsed as { ok: false; error: string };
      }
    }
  } catch {
    /* not JSON */
  }
  return null;
}

export type ChatProps = {
  currentSnapshot: SceneSnapshot;
  history: SceneSnapshot[];
  onAcceptDiff: (snapshot: SceneSnapshot) => void;
  onRejectDiff: () => void;
  mode?: AgentMode;
  /** When true, asks the server for a DebugTrace and streams it to console.log. */
  debug?: boolean;
  /** Optional override for the textarea placeholder. */
  inputPlaceholder?: string;
  /** Optional subtitle shown next to the agent name in the chat header. */
  headerSubtitle?: string;
  /** When true, the inline Diff stacks before/after vertically (for narrow panels). */
  compactDiff?: boolean;
};

export function Chat({
  currentSnapshot,
  history,
  onAcceptDiff,
  onRejectDiff,
  mode,
  debug = false,
  inputPlaceholder,
  headerSubtitle,
  compactDiff = false,
}: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // tool_use ids that the user has resolved (accepted or rejected) — keeps the
  // diff from re-appearing forever.
  const [resolved, setResolved] = useState<Set<string>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Walk the conversation; pair each tool_use with its tool_result and decide
  // which diff or plan (if any) is still pending. We only show one pending
  // artifact at a time — the most recent unresolved successful one.
  const { pendingDiff, pendingPlan, consumedToolUseIds } = useMemo(() => {
    const consumed = new Set<string>();
    let pendingDiff: { toolUseId: string; toolName: string; diff: ToolDiffPayload } | null = null;
    let pendingPlan: { toolUseId: string; plan: Plan } | null = null;

    // Index tool_results by tool_use_id
    const resultByUseId = new Map<string, ToolResultBlock>();
    for (const m of messages) {
      const blocks = asBlocks(m.content);
      for (const b of blocks) {
        if (b.type === "tool_result") {
          resultByUseId.set(b.tool_use_id, b);
        }
      }
    }

    // Walk in order; latest unresolved success wins (separately for diffs and plans)
    for (const m of messages) {
      const blocks = asBlocks(m.content);
      for (const b of blocks) {
        if (b.type !== "tool_use") continue;
        const result = resultByUseId.get(b.id);
        if (!result) continue;
        const parsed = parseToolResult(result.content);
        if (!parsed) continue;
        if (parsed.ok) {
          // Consume the result block (so it doesn't double-render as text)
          consumed.add(b.id);
          if (resolved.has(b.id)) continue;
          if ("plan" in parsed) {
            pendingPlan = { toolUseId: b.id, plan: parsed.plan };
          } else if ("diff" in parsed) {
            pendingDiff = { toolUseId: b.id, toolName: b.name, diff: parsed.diff };
          }
        }
      }
    }

    return { pendingDiff, pendingPlan, consumedToolUseIds: consumed };
  }, [messages, resolved]);

  async function submit(text?: string) {
    const trimmed = (text ?? input).trim();
    if (!trimmed || pending) return;
    const next: Message[] = [...messages, { role: "user", content: trimmed }];
    setMessages(next);
    setInput("");
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next, currentSnapshot, mode, debug }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error ?? `Request failed: ${res.status}`);
      }
      const data = (await res.json()) as {
        messages: Message[];
        debug?: DebugTrace;
      };
      if (debug && data.debug) {
        logDebugTrace(data.debug, trimmed);
      }
      setMessages(data.messages);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function handleAccept() {
    if (!pendingDiff) return;
    const a = pendingDiff.diff.after;
    const snap: SceneSnapshot = {
      id: a.id,
      description: a.description,
      mode: a.mode,
      pointCount: a.pointCount,
      data: a.data,
    };
    setResolved((s) => new Set(s).add(pendingDiff.toolUseId));
    onAcceptDiff(snap);
  }

  function handleReject() {
    if (!pendingDiff) return;
    setResolved((s) => new Set(s).add(pendingDiff.toolUseId));
    onRejectDiff();
  }

  // --- PLAN MODE: approve / reject -----------------------------------------
  function handlePlanApprove(plan: Plan) {
    if (!pendingPlan) return;
    setResolved((s) => new Set(s).add(pendingPlan.toolUseId));
    const firstStep = plan.steps[0];
    const tail = firstStep
      ? ` Proceed with step 1 (${firstStep.tool}).`
      : " Proceed.";
    void submit(`Approved.${tail}`);
  }

  function handlePlanReject() {
    if (!pendingPlan) return;
    setResolved((s) => new Set(s).add(pendingPlan.toolUseId));
    void submit("Plan rejected. Do not execute any steps; wait for new instructions.");
  }

  return (
    <aside className="flex h-full w-full flex-col bg-slate-950 text-slate-100">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-4">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
            Foreman agent
          </span>
          {headerSubtitle && (
            <span className="truncate font-mono text-[10px] uppercase tracking-wider text-brand-cyan">
              {headerSubtitle}
            </span>
          )}
          {debug && (
            <span
              className="rounded bg-cyan-900 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-cyan-100"
              title="Anthropic round-trips stream to browser console"
            >
              DEBUG
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            snap:{currentSnapshot.id} · {history.length}
          </span>
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-cyan" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            {pending ? "thinking" : "ready"}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 && !pending && (
          <div className="border-b border-dashed border-slate-800 bg-slate-900/30 p-4">
            <span className="mb-2 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
              System
            </span>
            <p className="text-sm leading-relaxed text-slate-400">
              {currentSnapshot.description}. Suggest cleaning returns next.
            </p>
          </div>
        )}

        {messages.map((m, i) => (
          <MessageRow
            key={i}
            message={m}
            consumed={consumedToolUseIds}
            pendingToolUseId={pendingDiff?.toolUseId ?? null}
            pendingDiff={pendingDiff}
            pendingPlanToolUseId={pendingPlan?.toolUseId ?? null}
            pendingPlan={pendingPlan}
            onAccept={handleAccept}
            onReject={handleReject}
            onPlanApprove={handlePlanApprove}
            onPlanReject={handlePlanReject}
            compactDiff={compactDiff}
            mode={mode}
          />
        ))}

        {pending && (
          <div className="border-b border-slate-800 px-4 py-3 text-xs text-slate-500">
            foreman is thinking…
          </div>
        )}

        {error && (
          <div className="m-4 rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

      </div>

      {/* Persistent contextual suggestions — always visible unless the user
          has work to resolve (pending diff/plan) or the agent is thinking. */}
      {!pending && !pendingDiff && !pendingPlan && (
        <div className="shrink-0 border-t border-slate-800 bg-slate-950/50 px-3 py-2">
          <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-wider text-slate-500">
            Suggested next
          </span>
          <div className="flex flex-col gap-1.5">
            {suggestionsFor(currentSnapshot).map((s) => (
              <button
                key={s}
                onClick={() => submit(s)}
                className="group flex items-center gap-2 rounded border border-slate-800 bg-slate-900 px-2 py-1.5 text-left text-xs transition-colors hover:border-brand-cyan/40 hover:bg-brand-cyan/5"
              >
                <Play className="h-3 w-3 shrink-0 text-slate-500 transition-colors group-hover:text-brand-cyan" />
                <span className="text-slate-300 group-hover:text-slate-100">{s}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        className="shrink-0 border-t border-slate-800 bg-slate-950 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={pending}
            rows={2}
            placeholder={inputPlaceholder ?? "Ask Foreman to clean, fit, or dimension…"}
            className="w-full resize-none rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 pr-10 text-sm text-slate-100 placeholder:text-slate-600 focus:border-brand-cyan focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={pending || !input.trim()}
            className="absolute bottom-2 right-2 rounded bg-slate-100 p-1.5 text-slate-900 transition-colors hover:bg-white disabled:opacity-30"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-600">
          <span>Shift+Enter for newline</span>
          <span>claude-sonnet-4-6</span>
        </div>
      </form>
    </aside>
  );
}

function MessageRow({
  message,
  consumed,
  pendingToolUseId,
  pendingDiff,
  pendingPlanToolUseId,
  pendingPlan,
  onAccept,
  onReject,
  onPlanApprove,
  onPlanReject,
  compactDiff = false,
  mode,
}: {
  message: Message;
  consumed: Set<string>;
  pendingToolUseId: string | null;
  pendingDiff: { toolUseId: string; toolName: string; diff: ToolDiffPayload } | null;
  pendingPlanToolUseId: string | null;
  pendingPlan: { toolUseId: string; plan: Plan } | null;
  onAccept: () => void;
  onReject: () => void;
  onPlanApprove: (plan: Plan) => void;
  onPlanReject: () => void;
  compactDiff?: boolean;
  mode?: AgentMode;
}) {
  const blocks = asBlocks(message.content);
  const isUser = message.role === "user";

  // If this is a user message that's only tool_result blocks, render the
  // results in a more subdued way (or skip the avatar).
  const onlyToolResults =
    isUser && blocks.every((b) => b.type === "tool_result");

  return (
    <div
      className={cn(
        "flex flex-col gap-2 border-b border-slate-800 px-4 py-3",
        isUser ? "bg-slate-950" : "bg-slate-900/40",
      )}
    >
      {!onlyToolResults && (
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px]",
              isUser
                ? "border-slate-700 bg-slate-800 text-slate-300"
                : "border-brand-cyan/40 bg-brand-shadow/30 text-brand-cyan",
            )}
          >
            {isUser ? "U" : "F"}
          </div>
          <span
            className={cn(
              "font-mono text-[10px] font-semibold uppercase tracking-wider",
              isUser ? "text-slate-500" : "text-brand-cyan",
            )}
          >
            {isUser ? "You" : "Foreman"}
          </span>
        </div>
      )}

      <div className={cn("flex flex-col gap-2", onlyToolResults ? "" : "pl-7")}>
        {blocks.map((b, idx) => {
          if (b.type === "text") {
            if (!b.text) return null;
            if (isUser) {
              return (
                <p key={idx} className="text-sm leading-relaxed text-slate-200">
                  {b.text}
                </p>
              );
            }
            return <div key={idx}>{renderAssistantText(b.text, mode)}</div>;
          }
          if (b.type === "tool_use") {
            const isPendingThisDiff = pendingToolUseId === b.id && pendingDiff;
            // --- PLAN MODE render branch (self-contained) ----------------
            const isPendingThisPlan =
              pendingPlanToolUseId === b.id && pendingPlan;
            return (
              <div key={idx} className="flex flex-col gap-2">
                <ToolUseRow block={b} />
                {isPendingThisPlan && (
                  <PlanCard
                    plan={pendingPlan.plan}
                    onApprove={onPlanApprove}
                    onReject={onPlanReject}
                  />
                )}
                {isPendingThisDiff && (
                  <Diff
                    toolName={pendingDiff.toolName}
                    summary={pendingDiff.diff.summary}
                    affected={pendingDiff.diff.affected}
                    before={{
                      label: `BEFORE · ${pendingDiff.diff.before.id}`,
                      preview: <SnapshotPreview snap={pendingDiff.diff.before} tone="before" />,
                    }}
                    after={{
                      label: `AFTER · ${pendingDiff.diff.after.id}`,
                      preview: <SnapshotPreview snap={pendingDiff.diff.after} tone="after" />,
                    }}
                    onAccept={onAccept}
                    onReject={onReject}
                    compact={compactDiff}
                  />
                )}
              </div>
            );
          }
          if (b.type === "tool_result") {
            if (consumed.has(b.tool_use_id)) return null;
            return <ToolResultRow key={idx} block={b} />;
          }
          return null;
        })}
      </div>
    </div>
  );
}

function ToolUseRow({ block }: { block: ToolUseBlock }) {
  const args = Object.entries(block.input)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(", ");
  return (
    <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5 font-mono">
      <div className="mb-1.5 flex items-center gap-2">
        <Settings className="h-3 w-3 text-brand-cyan" />
        <span className="text-[10px] text-brand-cyan">TOOL: {block.name}</span>
        <Badge variant="success" className="ml-auto">
          <CheckCircle2 className="h-2.5 w-2.5" /> running
        </Badge>
      </div>
      {args && (
        <div className="pl-5 text-[11px] text-slate-400">
          <CornerDownRight className="mr-1 inline h-3 w-3 text-slate-600" />
          {args}
        </div>
      )}
    </div>
  );
}

function ToolResultRow({ block }: { block: ToolResultBlock }) {
  const parsed = parseToolResult(block.content);
  if (parsed && !parsed.ok) {
    return (
      <div className="rounded border border-amber-500/40 bg-amber-500/10 p-2 font-mono text-[11px] text-amber-200">
        <span className="text-amber-400">↳ error </span>
        <span className="text-amber-100">{parsed.error}</span>
      </div>
    );
  }
  return (
    <div className="rounded border border-slate-800 bg-slate-900/40 p-2 font-mono text-[11px] text-slate-400">
      <span className="text-slate-600">↳ result </span>
      <span className="text-slate-300">{block.content}</span>
    </div>
  );
}

function SnapshotPreview({
  snap,
  tone,
}: {
  snap: { id: string; description: string; pointCount?: number; mode: SceneMode };
  tone: "before" | "after";
}) {
  const Icon = snap.mode === "sheet" ? LayoutGrid : snap.mode === "2d_plan" ? MapIcon : Boxes;
  const isAfter = tone === "after";
  return (
    <div
      className={cn(
        "flex h-full flex-col items-start justify-end gap-1 p-3",
        isAfter
          ? "bg-gradient-to-br from-brand-cyan/10 via-brand-shadow/20 to-slate-950 text-brand-cyan"
          : "bg-gradient-to-br from-slate-800/30 via-slate-900 to-slate-950 text-slate-400",
      )}
    >
      <Icon
        className={cn(
          "mb-auto h-8 w-8 mt-4 self-center",
          isAfter ? "text-brand-cyan/80" : "text-slate-500",
        )}
      />
      <span className="font-mono text-[10px] uppercase tracking-wider opacity-80">
        {snap.mode.replace("_", " ")}
      </span>
      <span
        className={cn(
          "line-clamp-2 text-[11px] leading-snug",
          isAfter ? "text-slate-100" : "text-slate-300",
        )}
      >
        {snap.description}
      </span>
      {snap.pointCount !== undefined && (
        <span className="font-mono text-[10px] tabular-nums opacity-70">
          {snap.pointCount.toLocaleString()} pts
        </span>
      )}
    </div>
  );
}
