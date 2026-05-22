import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "./system-prompt";
import { PLAN_MODE_SYSTEM_SUFFIX } from "./plan-mode";
import { TEACH_MODE_SYSTEM_SUFFIX } from "./teach-mode";
import { TOOLS, runTool } from "./tools";
import type { SceneSnapshot } from "@/lib/scene/types";
import type { DebugRound, DebugTrace } from "./debug-types";

const MAX_ROUNDS = 6;
const MODEL = "claude-sonnet-4-6";

export type AgentMode = "standard" | "plan" | "teach";

export type RunAgentLoopArgs = {
  messages: Anthropic.MessageParam[];
  currentSnapshot: SceneSnapshot;
  signal?: AbortSignal;
  mode?: AgentMode;
  debug?: boolean;
};

export type RunAgentLoopResult = {
  messages: Anthropic.MessageParam[];
  debug?: DebugTrace;
};

export async function runAgentLoop({
  messages,
  currentSnapshot,
  signal,
  mode = "standard",
  debug = false,
}: RunAgentLoopArgs): Promise<RunAgentLoopResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set on the server.");
  }

  const client = new Anthropic({ apiKey });
  const convo: Anthropic.MessageParam[] = [...messages];

  let systemPrompt = SYSTEM_PROMPT;
  if (mode === "plan") systemPrompt += PLAN_MODE_SYSTEM_SUFFIX;
  else if (mode === "teach") systemPrompt += TEACH_MODE_SYSTEM_SUFFIX;

  const rounds: DebugRound[] = [];
  const traceStart = Date.now();
  let totalIn = 0;
  let totalOut = 0;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const reqMessagesSnapshot = debug
      ? structuredClone(convo)
      : ([] as Anthropic.MessageParam[]);
    const t0 = Date.now();

    const res = await client.messages.create(
      {
        model: MODEL,
        max_tokens: 1024,
        system: systemPrompt,
        tools: TOOLS,
        messages: convo,
      },
      { signal },
    );

    const latencyMs = Date.now() - t0;
    totalIn += res.usage?.input_tokens ?? 0;
    totalOut += res.usage?.output_tokens ?? 0;

    convo.push({ role: "assistant", content: res.content });

    const toolUses = res.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
    );

    const toolExecutions: DebugRound["toolExecutions"] = [];

    if (toolUses.length > 0 && res.stop_reason === "tool_use") {
      const toolResults: Anthropic.ToolResultBlockParam[] = toolUses.map(
        (tu) => {
          const tt0 = Date.now();
          const result = runTool(tu.name, tu.input, { currentSnapshot });
          const ttDur = Date.now() - tt0;
          if (debug) {
            toolExecutions.push({
              toolUseId: tu.id,
              name: tu.name,
              input: tu.input,
              result,
              durationMs: ttDur,
            });
          }
          return {
            type: "tool_result" as const,
            tool_use_id: tu.id,
            content: JSON.stringify(result),
            is_error: !result.ok,
          };
        },
      );
      convo.push({ role: "user", content: toolResults });
    }

    if (debug) {
      rounds.push({
        round: round + 1,
        request: {
          model: MODEL,
          system: systemPrompt,
          tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
          messages: reqMessagesSnapshot,
        },
        response: {
          content: res.content,
          stop_reason: res.stop_reason ?? null,
          usage: {
            input_tokens: res.usage?.input_tokens ?? 0,
            output_tokens: res.usage?.output_tokens ?? 0,
          },
          latencyMs,
        },
        toolExecutions,
      });
    }

    if (res.stop_reason !== "tool_use") break;
    if (toolUses.length === 0) break;
  }

  return {
    messages: convo,
    debug: debug
      ? {
          mode,
          initialSnapshot: currentSnapshot,
          rounds,
          totalLatencyMs: Date.now() - traceStart,
          totalTokens: { input: totalIn, output: totalOut },
        }
      : undefined,
  };
}
