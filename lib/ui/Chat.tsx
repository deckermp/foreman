"use client";

import { useState } from "react";

type TextBlock = { type: "text"; text: string };
type ToolUseBlock = {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
};
type ToolResultBlock = {
  type: "tool_result";
  tool_use_id: string;
  content: string;
};
type ContentBlock = TextBlock | ToolUseBlock | ToolResultBlock;

type Message = {
  role: "user" | "assistant";
  content: string | ContentBlock[];
};

function asBlocks(content: Message["content"]): ContentBlock[] {
  if (typeof content === "string") return [{ type: "text", text: content }];
  return content;
}

function ToolUseCard({ block }: { block: ToolUseBlock }) {
  const args = Object.entries(block.input)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(", ");
  return (
    <div className="my-1 rounded-md border border-amber-400/30 bg-amber-400/[0.06] px-3 py-2 font-mono text-xs text-amber-200">
      <span className="text-amber-400">→ tool </span>
      <span className="text-amber-100">{block.name}</span>
      <span className="text-amber-300/70">({args})</span>
    </div>
  );
}

function ToolResultRow({ block }: { block: ToolResultBlock }) {
  return (
    <div className="my-1 rounded-md border border-zinc-700/60 bg-zinc-900/60 px-3 py-2 font-mono text-[11px] text-zinc-400">
      <span className="text-zinc-500">← result </span>
      <span className="text-zinc-300">{block.content}</span>
    </div>
  );
}

function MessageRow({ message }: { message: Message }) {
  const blocks = asBlocks(message.content);
  const isUser = message.role === "user";

  return (
    <div className="flex flex-col gap-1">
      <div className="text-[10px] uppercase tracking-wider text-zinc-500">
        {isUser ? "you" : "foreman"}
      </div>
      <div className="flex flex-col gap-1">
        {blocks.map((b, idx) => {
          if (b.type === "text") {
            return (
              <div
                key={idx}
                className={
                  isUser
                    ? "text-sm text-zinc-100"
                    : "text-sm text-zinc-200 whitespace-pre-wrap"
                }
              >
                {b.text}
              </div>
            );
          }
          if (b.type === "tool_use") return <ToolUseCard key={idx} block={b} />;
          if (b.type === "tool_result")
            return <ToolResultRow key={idx} block={b} />;
          return null;
        })}
      </div>
    </div>
  );
}

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const trimmed = input.trim();
    if (!trimmed || pending) return;
    const next: Message[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(next);
    setInput("");
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error ?? `Request failed: ${res.status}`);
      }
      const data = (await res.json()) as { messages: Message[] };
      setMessages(data.messages);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex h-full flex-col border-l border-zinc-800 bg-[#0b0e14]">
      <div className="border-b border-zinc-800 px-4 py-3">
        <div className="text-xs font-medium uppercase tracking-widest text-zinc-400">
          Chat
        </div>
        <div className="text-[11px] text-zinc-600">
          Day 1 wire test — try “say hi back”
        </div>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="text-sm text-zinc-500">
            No messages yet. Ask the agent to echo something.
          </div>
        )}
        {messages.map((m, i) => (
          <MessageRow key={i} message={m} />
        ))}
        {pending && (
          <div className="text-xs text-zinc-500">foreman is thinking…</div>
        )}
        {error && (
          <div className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}
      </div>
      <form
        className="border-t border-zinc-800 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
            placeholder="Message Foreman…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={pending}
          />
          <button
            type="submit"
            disabled={pending || !input.trim()}
            className="rounded-md bg-zinc-100 px-3 py-2 text-sm font-medium text-zinc-900 disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
