import type Anthropic from "@anthropic-ai/sdk";
import type { SceneSnapshot } from "@/lib/scene/types";

export type EvalCase = {
  id: string;
  name: string;
  description: string;
  input: {
    initialSnapshot?: SceneSnapshot;
    userMessage?: string;
    history?: SceneSnapshot[];
    [k: string]: unknown;
  };
  expected: Record<string, unknown>;
};

export type ToolCallTrace = {
  name: string;
  input: unknown;
  ok: boolean;
  error?: string;
  afterSnapshot?: SceneSnapshot;
};

export type CaseTrace = {
  caseId: string;
  agentMessages?: Anthropic.MessageParam[];
  toolCalls: ToolCallTrace[];
  finalSnapshot?: SceneSnapshot;
  finalText?: string;
  durationMs: number;
  error?: string;
};

export type ScoreResult = {
  name: string;
  passed: boolean;
  detail: string;
};

export type CaseResult = {
  caseId: string;
  caseName: string;
  trace: CaseTrace;
  scores: ScoreResult[];
  passed: boolean;
};
