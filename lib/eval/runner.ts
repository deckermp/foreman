import type Anthropic from "@anthropic-ai/sdk";
import { runAgentLoop } from "@/lib/agent/loop";
import { runTool, type ToolResult } from "@/lib/agent/tools";
import type { SceneSnapshot } from "@/lib/scene/types";
import type { CaseResult, CaseTrace, EvalCase, ScoreResult, ToolCallTrace } from "./types";
import { scoreStructural, type StructuralExpectation } from "./scorers/structural";
import { scoreLLMJudge, type LLMJudgeRubric } from "./scorers/llm-judge";
import { scoreTrace, type TracePredicateSpec } from "./scorers/trace";

/**
 * Runs a single eval case end-to-end:
 *   1. invokes the agent loop with the case's initial snapshot + message,
 *   2. replays each tool_use server-side to capture full ToolResult diffs,
 *   3. derives a final snapshot by walking the successful diffs in order,
 *   4. applies the case's scorers.
 *
 * The undo-correctness case bypasses the agent and exercises the scene
 * history slice directly, so the harness still demos with no API key set.
 */
export async function runCase(c: EvalCase): Promise<CaseResult> {
  const t0 = Date.now();

  if (c.expected?.scorer === "undo") {
    return runUndoCase(c, t0);
  }

  const initial = c.input.initialSnapshot;
  const userMessage = c.input.userMessage;
  if (!initial || !userMessage) {
    return failed(c, t0, "case missing initialSnapshot or userMessage");
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return failed(c, t0, "ANTHROPIC_API_KEY not set on server");
  }

  let convo: Anthropic.MessageParam[];
  try {
    const result = await runAgentLoop({
      messages: [{ role: "user", content: userMessage }],
      currentSnapshot: initial,
    });
    convo = result.messages;
  } catch (e) {
    return failed(c, t0, e instanceof Error ? e.message : String(e));
  }

  // Walk the conversation; replay each tool_use under a tracked snapshot so
  // we capture diff payloads and advance the snapshot for downstream calls.
  const toolCalls: ToolCallTrace[] = [];
  let snapshot: SceneSnapshot = initial;
  let finalText = "";

  for (const msg of convo) {
    if (typeof msg.content === "string") {
      if (msg.role === "assistant") finalText = msg.content;
      continue;
    }
    for (const block of msg.content) {
      if (block.type === "text" && msg.role === "assistant") {
        finalText = block.text;
      }
      if (block.type === "tool_use") {
        const result: ToolResult = runTool(block.name, block.input, {
          currentSnapshot: snapshot,
        });
        // Stash summary + affected length on the input record so structural
        // scorers can read them later without re-plumbing the trace shape.
        const annotatedInput: Record<string, unknown> = {
          ...(block.input as Record<string, unknown>),
        };
        if (result.ok && "diff" in result) {
          annotatedInput.__summary = result.diff.summary;
          annotatedInput.__affectedLength = result.diff.affected.length;
        }
        const trace: ToolCallTrace = {
          name: block.name,
          input: annotatedInput,
          ok: result.ok,
          error: result.ok ? undefined : result.error,
          afterSnapshot:
            result.ok && "diff" in result
              ? {
                  id: result.diff.after.id,
                  description: result.diff.after.description,
                  mode: result.diff.after.mode,
                  pointCount: result.diff.after.pointCount,
                  data: result.diff.after.data,
                }
              : undefined,
        };
        toolCalls.push(trace);
        if (result.ok) {
          snapshot = trace.afterSnapshot!;
        }
      }
    }
  }

  const trace: CaseTrace = {
    caseId: c.id,
    agentMessages: convo,
    toolCalls,
    finalSnapshot: snapshot,
    finalText,
    durationMs: Date.now() - t0,
  };

  const scores: ScoreResult[] = [];
  const scorerKind = (c.expected.scorer as string | undefined) ?? "structural";

  if (scorerKind === "structural") {
    scores.push(scoreStructural(trace, c.expected.structural as StructuralExpectation));
  } else if (scorerKind === "llm-judge") {
    scores.push(await scoreLLMJudge(trace, c.expected.rubric as LLMJudgeRubric));
  } else if (scorerKind === "trace") {
    scores.push(scoreTrace(trace, c.expected.trace as TracePredicateSpec));
  } else {
    scores.push({
      name: scorerKind,
      passed: false,
      detail: `unknown scorer kind: ${scorerKind}`,
    });
  }

  return {
    caseId: c.id,
    caseName: c.name,
    trace,
    scores,
    passed: scores.every((s) => s.passed),
  };
}

function runUndoCase(c: EvalCase, t0: number): CaseResult {
  const history = (c.input.history as SceneSnapshot[]) ?? [];
  const undoToId = c.input.undoToId as string | undefined;
  const expected = c.expected.undo as {
    afterUndoLength: number;
    headId: string;
    headMode?: string;
  };

  const failures: string[] = [];
  // Mirror app/demo/page.tsx handleUndo: slice(0, idx + 1)
  const idx = history.findIndex((s) => s.id === undoToId);
  if (idx === -1) {
    failures.push(`undoToId '${undoToId}' not found in history`);
  }
  const sliced = idx === -1 ? history : history.slice(0, idx + 1);

  if (sliced.length !== expected.afterUndoLength) {
    failures.push(
      `expected history length ${expected.afterUndoLength} after undo, got ${sliced.length}`,
    );
  }
  const head = sliced[sliced.length - 1];
  if (!head || head.id !== expected.headId) {
    failures.push(
      `expected head.id='${expected.headId}', got '${head?.id ?? "(none)"}'`,
    );
  }
  if (expected.headMode && head && head.mode !== expected.headMode) {
    failures.push(
      `expected head.mode='${expected.headMode}', got '${head.mode}'`,
    );
  }

  const score: ScoreResult = {
    name: "undo",
    passed: failures.length === 0,
    detail:
      failures.length === 0
        ? `Sliced ${history.length}→${sliced.length}, head='${head?.id}' (${head?.mode}).`
        : failures.join(" | "),
  };

  return {
    caseId: c.id,
    caseName: c.name,
    trace: {
      caseId: c.id,
      toolCalls: [],
      finalSnapshot: head,
      durationMs: Date.now() - t0,
    },
    scores: [score],
    passed: score.passed,
  };
}

function failed(c: EvalCase, t0: number, error: string): CaseResult {
  return {
    caseId: c.id,
    caseName: c.name,
    trace: {
      caseId: c.id,
      toolCalls: [],
      durationMs: Date.now() - t0,
      error,
    },
    scores: [{ name: "runner", passed: false, detail: error }],
    passed: false,
  };
}
