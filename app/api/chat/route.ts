import Anthropic from "@anthropic-ai/sdk";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

const SYSTEM = `You are Foreman, an AI copilot for architects. Today you are wired up to a single test tool called "echo".

When the user asks you to "say hi back" or otherwise probes the wire, call echo with their message. Otherwise reply tersely in plain text. Do not narrate your reasoning.`;

const TOOLS: Anthropic.Tool[] = [
  {
    name: "echo",
    description:
      "Echoes a message back to the user verbatim. Use this when the user is testing the wire (e.g. 'say hi back', 'echo this').",
    input_schema: {
      type: "object",
      properties: {
        message: { type: "string", description: "The message to echo." },
      },
      required: ["message"],
    },
  },
];

function runTool(name: string, input: unknown): unknown {
  if (name === "echo") {
    const msg =
      typeof input === "object" && input !== null && "message" in input
        ? String((input as { message: unknown }).message ?? "")
        : "";
    return { echoed: msg };
  }
  return { error: `Unknown tool: ${name}` };
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "ANTHROPIC_API_KEY is not set on the server." },
      { status: 500 },
    );
  }

  const body = await req.json();
  const messages: Anthropic.MessageParam[] = Array.isArray(body?.messages)
    ? body.messages
    : [];

  const client = new Anthropic({ apiKey });
  const convo: Anthropic.MessageParam[] = [...messages];

  for (let round = 0; round < 4; round++) {
    const res = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: SYSTEM,
      tools: TOOLS,
      messages: convo,
    });

    convo.push({ role: "assistant", content: res.content });

    if (res.stop_reason !== "tool_use") break;

    const toolResults: Anthropic.ToolResultBlockParam[] = res.content
      .filter(
        (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
      )
      .map((tu) => ({
        type: "tool_result" as const,
        tool_use_id: tu.id,
        content: JSON.stringify(runTool(tu.name, tu.input)),
      }));

    convo.push({ role: "user", content: toolResults });
  }

  return Response.json({ messages: convo });
}
