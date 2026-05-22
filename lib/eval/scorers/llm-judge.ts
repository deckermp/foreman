import Anthropic from "@anthropic-ai/sdk";
import type { CaseTrace, ScoreResult } from "../types";

export type LLMJudgeRubric = {
  requiredStrings?: string[];
  instructions: string;
};

const JUDGE_MODEL = "claude-sonnet-4-6";

/**
 * Calls Claude to grade a free-form assistant reply against a rubric. The
 * judge MUST return strict JSON { "passed": bool, "reasoning": string }.
 *
 * We bias toward determinism by also doing a cheap substring sanity check on
 * `requiredStrings`. The model still has to confirm the substance, but a
 * missing required string short-circuits to a fail with a clear reason.
 */
export async function scoreLLMJudge(
  trace: CaseTrace,
  rubric: LLMJudgeRubric,
): Promise<ScoreResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      name: "llm-judge",
      passed: false,
      detail: "ANTHROPIC_API_KEY not set; LLM-judge scorer skipped (fail).",
    };
  }

  const reply = (trace.finalText ?? "").trim();
  if (!reply) {
    return {
      name: "llm-judge",
      passed: false,
      detail: "agent produced no final text to judge",
    };
  }

  if (rubric.requiredStrings?.length) {
    const missing = rubric.requiredStrings.filter(
      (s) => !reply.toLowerCase().includes(s.toLowerCase()),
    );
    if (missing.length > 0) {
      return {
        name: "llm-judge",
        passed: false,
        detail: `required strings missing from reply: ${missing.join(", ")}`,
      };
    }
  }

  const client = new Anthropic({ apiKey });
  const prompt = `You are grading a single assistant reply against a rubric. Return STRICT JSON only — no prose, no code fences — in this exact shape:
{"passed": <true|false>, "reasoning": "<one sentence>"}

Rubric:
${rubric.instructions}

Assistant reply:
"""
${reply}
"""
`;

  try {
    const res = await client.messages.create({
      model: JUDGE_MODEL,
      max_tokens: 256,
      messages: [{ role: "user", content: prompt }],
    });

    const textBlock = res.content.find(
      (b): b is Anthropic.TextBlock => b.type === "text",
    );
    const raw = textBlock?.text?.trim() ?? "";
    const jsonStr = extractJSON(raw);
    const parsed = JSON.parse(jsonStr) as { passed?: boolean; reasoning?: string };

    return {
      name: "llm-judge",
      passed: parsed.passed === true,
      detail: parsed.reasoning ?? "(no reasoning returned)",
    };
  } catch (e) {
    return {
      name: "llm-judge",
      passed: false,
      detail: `judge call failed: ${e instanceof Error ? e.message : String(e)}`,
    };
  }
}

function extractJSON(s: string): string {
  // Permit replies wrapped in ```json fences; pull the first {...} block.
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fence?.[1] ?? s).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return body;
  return body.slice(start, end + 1);
}
