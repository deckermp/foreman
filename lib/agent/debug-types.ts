import type Anthropic from "@anthropic-ai/sdk";
import type { AgentMode } from "./loop";
import type { SceneSnapshot } from "@/lib/scene/types";
import type { ToolResult } from "./tools";

/**
 * Per-round trace of one Anthropic round-trip plus any tools that ran in
 * response. Captured server-side when `debug: true` is passed to runAgentLoop,
 * returned to the client, and streamed into the browser console.
 */
export type DebugRound = {
  round: number;
  request: {
    model: string;
    system: string;
    tools: { name: string; description?: string }[];
    messages: Anthropic.MessageParam[];
  };
  response: {
    content: Anthropic.ContentBlock[];
    stop_reason: string | null;
    usage: { input_tokens: number; output_tokens: number };
    latencyMs: number;
  };
  toolExecutions: {
    toolUseId: string;
    name: string;
    input: unknown;
    result: ToolResult;
    durationMs: number;
  }[];
};

export type DebugTrace = {
  mode: AgentMode;
  initialSnapshot: SceneSnapshot;
  rounds: DebugRound[];
  totalLatencyMs: number;
  totalTokens: { input: number; output: number };
};
