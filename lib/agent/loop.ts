import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "./system-prompt";
import { PLAN_MODE_SYSTEM_SUFFIX } from "./plan-mode";
import { TEACH_MODE_SYSTEM_SUFFIX } from "./teach-mode";
import { TOOLS, runTool } from "./tools";
import type { SceneSnapshot } from "@/lib/scene/types";

const MAX_ROUNDS = 6;

export type AgentMode = "standard" | "plan" | "teach";

export type RunAgentLoopArgs = {
  messages: Anthropic.MessageParam[];
  currentSnapshot: SceneSnapshot;
  signal?: AbortSignal;
  mode?: AgentMode;
};

export async function runAgentLoop({
  messages,
  currentSnapshot,
  signal,
  mode,
}: RunAgentLoopArgs): Promise<Anthropic.MessageParam[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set on the server.");
  }

  const client = new Anthropic({ apiKey });
  const convo: Anthropic.MessageParam[] = [...messages];

  let systemPrompt = SYSTEM_PROMPT;
  if (mode === "plan") systemPrompt += PLAN_MODE_SYSTEM_SUFFIX;
  else if (mode === "teach") systemPrompt += TEACH_MODE_SYSTEM_SUFFIX;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const res = await client.messages.create(
      {
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        system: systemPrompt,
        tools: TOOLS,
        messages: convo,
      },
      { signal },
    );

    convo.push({ role: "assistant", content: res.content });

    if (res.stop_reason !== "tool_use") break;

    const toolUses = res.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
    );

    if (toolUses.length === 0) break;

    const toolResults: Anthropic.ToolResultBlockParam[] = toolUses.map((tu) => {
      const result = runTool(tu.name, tu.input, { currentSnapshot });
      return {
        type: "tool_result" as const,
        tool_use_id: tu.id,
        content: JSON.stringify(result),
        is_error: !result.ok,
      };
    });

    convo.push({ role: "user", content: toolResults });
  }

  return convo;
}
