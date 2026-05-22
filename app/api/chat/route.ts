import type { NextRequest } from "next/server";
import type Anthropic from "@anthropic-ai/sdk";
import { runAgentLoop, type AgentMode } from "@/lib/agent/loop";
import { initialSnapshot } from "@/lib/scene/states";
import type { SceneSnapshot } from "@/lib/scene/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "ANTHROPIC_API_KEY is not set on the server." },
      { status: 500 },
    );
  }

  let body: {
    messages?: Anthropic.MessageParam[];
    currentSnapshot?: SceneSnapshot;
    mode?: AgentMode;
    debug?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const messages: Anthropic.MessageParam[] = Array.isArray(body?.messages)
    ? body.messages
    : [];
  const currentSnapshot: SceneSnapshot = body?.currentSnapshot ?? initialSnapshot;
  const mode: AgentMode | undefined =
    body?.mode === "plan" || body?.mode === "teach" || body?.mode === "standard"
      ? body.mode
      : undefined;
  const debug = body?.debug === true;

  try {
    const result = await runAgentLoop({
      messages,
      currentSnapshot,
      signal: req.signal,
      mode,
      debug,
    });
    return Response.json({ messages: result.messages, debug: result.debug });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return Response.json({ error: msg }, { status: 500 });
  }
}
