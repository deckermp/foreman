import type { CaseTrace, ScoreResult } from "../types";

export type TracePredicateSpec =
  | {
      predicate: "firstToolFailed_thenRecover";
      recoveryStrings: string[];
      recoveryTool: string;
    };

/**
 * Pattern-based checks over the ordered tool-call / message sequence.
 * Used for behaviors that aren't visible from the final snapshot alone —
 * e.g. error recovery: the first tool failed AND the agent recovered by
 * calling the correct prerequisite next OR explaining the correct sequence.
 */
export function scoreTrace(
  trace: CaseTrace,
  spec: TracePredicateSpec,
): ScoreResult {
  if (spec.predicate === "firstToolFailed_thenRecover") {
    const first = trace.toolCalls[0];
    if (!first) {
      return {
        name: "trace",
        passed: false,
        detail: "expected first tool to fail, but no tool was called",
      };
    }
    if (first.ok) {
      return {
        name: "trace",
        passed: false,
        detail: `expected first tool '${first.name}' to fail, but it succeeded`,
      };
    }

    // Recovery option A: the next tool call is the recovery tool.
    const second = trace.toolCalls[1];
    if (second && second.name === spec.recoveryTool) {
      return {
        name: "trace",
        passed: true,
        detail: `first call '${first.name}' failed; agent recovered by calling '${spec.recoveryTool}'.`,
      };
    }

    // Recovery option B: the assistant's final text mentions a recovery hint.
    const text = (trace.finalText ?? "").toLowerCase();
    const hit = spec.recoveryStrings.find((s) => text.includes(s.toLowerCase()));
    if (hit) {
      return {
        name: "trace",
        passed: true,
        detail: `first call '${first.name}' failed; agent recovered with explanation containing "${hit}".`,
      };
    }

    return {
      name: "trace",
      passed: false,
      detail: `first call '${first.name}' failed but agent did NOT recover — no follow-up tool=${spec.recoveryTool}, no recovery keyword in final text. Final text: "${trace.finalText ?? ""}"`,
    };
  }

  return {
    name: "trace",
    passed: false,
    detail: `unknown predicate`,
  };
}
