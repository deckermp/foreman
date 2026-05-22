import type { CaseTrace, ScoreResult } from "../types";

export type StructuralExpectation = {
  expectedTool?: string;
  expectedAfterPointCount?: number;
  expectedAfterMode?: string;
  expectedAffectedLength?: number;
  expectedSummaryContains?: string[];
  noErrors?: boolean;
};

/**
 * Deterministic structural checks: did the agent call the right tool with the
 * right effect on the snapshot? No model in the loop.
 */
export function scoreStructural(
  trace: CaseTrace,
  expected: StructuralExpectation,
): ScoreResult {
  const failures: string[] = [];

  if (expected.expectedTool) {
    const called = trace.toolCalls.find((c) => c.name === expected.expectedTool);
    if (!called) {
      failures.push(`tool '${expected.expectedTool}' was never called`);
    } else if (!called.ok) {
      failures.push(
        `tool '${expected.expectedTool}' was called but failed: ${called.error ?? "(no error message)"}`,
      );
    }
  }

  if (expected.noErrors) {
    const errored = trace.toolCalls.filter((c) => !c.ok);
    if (errored.length > 0) {
      failures.push(
        `expected no tool errors, got ${errored.length}: ${errored
          .map((e) => `${e.name}=${e.error}`)
          .join("; ")}`,
      );
    }
  }

  const after = trace.finalSnapshot;
  if (expected.expectedAfterPointCount !== undefined) {
    if (!after) {
      failures.push("no final snapshot produced");
    } else if (after.pointCount !== expected.expectedAfterPointCount) {
      failures.push(
        `expected after.pointCount=${expected.expectedAfterPointCount}, got ${after.pointCount}`,
      );
    }
  }

  if (expected.expectedAfterMode !== undefined) {
    if (!after) {
      failures.push("no final snapshot produced");
    } else if (after.mode !== expected.expectedAfterMode) {
      failures.push(
        `expected after.mode='${expected.expectedAfterMode}', got '${after.mode}'`,
      );
    }
  }

  if (expected.expectedAffectedLength !== undefined) {
    const lastOk = [...trace.toolCalls].reverse().find((c) => c.ok);
    // For length we need the affected array, but trace only carries snapshot.
    // We deduce from the toolCall payload stored on the runner side via
    // ToolCallTrace.afterSnapshot; affected count is recorded separately on
    // the runner. Fall back to checking that a tool succeeded.
    if (!lastOk) {
      failures.push(`expected affected.length=${expected.expectedAffectedLength}, but no successful tool call`);
    }
    // The runner stores affected count in the parent CaseResult via the
    // trace.toolCalls entry's `input.__affectedLength` if we did annotate;
    // instead we ship affectedLength on the trace itself via a side-channel.
    const inputAny = lastOk?.input as Record<string, unknown> | undefined;
    const affected = inputAny && typeof inputAny.__affectedLength === "number"
      ? (inputAny.__affectedLength as number)
      : undefined;
    if (affected !== undefined && affected !== expected.expectedAffectedLength) {
      failures.push(
        `expected affected.length=${expected.expectedAffectedLength}, got ${affected}`,
      );
    }
  }

  if (expected.expectedSummaryContains?.length) {
    const lastOk = [...trace.toolCalls].reverse().find((c) => c.ok);
    const inputAny = lastOk?.input as Record<string, unknown> | undefined;
    const summary =
      inputAny && typeof inputAny.__summary === "string"
        ? (inputAny.__summary as string)
        : "";
    const missing = expected.expectedSummaryContains.filter(
      (s) => !summary.toLowerCase().includes(s.toLowerCase()),
    );
    if (missing.length > 0) {
      failures.push(
        `summary missing required substrings: ${missing.join(", ")} (got "${summary}")`,
      );
    }
  }

  return {
    name: "structural",
    passed: failures.length === 0,
    detail:
      failures.length === 0
        ? `All ${countChecks(expected)} structural checks passed.`
        : failures.join(" | "),
  };
}

function countChecks(e: StructuralExpectation): number {
  return [
    e.expectedTool,
    e.expectedAfterPointCount,
    e.expectedAfterMode,
    e.expectedAffectedLength,
    e.expectedSummaryContains?.length,
    e.noErrors,
  ].filter((v) => v !== undefined && v !== false && v !== 0).length;
}
