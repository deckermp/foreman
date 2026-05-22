"use client";

import { useRef, useState } from "react";
import { ArrowRight, CheckCircle2, CornerDownRight, Play, Settings } from "lucide-react";
import { cn } from "./utils";
import { Badge } from "./Badge";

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

const SUGGESTED_ACTIONS = [
  "Clean ground and vegetation returns",
  "Match scan to survey control",
  "Fit exterior walls",
  "Draft A100 site plan",
];

function asBlocks(content: Message["content"]): ContentBlock[] {
  if (typeof content === "string") return [{ type: "text", text: content }];
  return content;
}

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function submit(text?: string) {
    const trimmed = (text ?? input).trim();
    if (!trimmed || pending) return;
    const next: Message[] = [...messages, { role: "user", content: trimmed }];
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

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <aside className="flex h-full w-full flex-col bg-slate-950 text-slate-100">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-4">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
          Foreman agent
        </span>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-cyan" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            {pending ? "thinking" : "ready"}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 && !pending && (
          <div className="border-b border-dashed border-slate-800 bg-slate-900/30 p-4">
            <span className="mb-2 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
              System
            </span>
            <p className="text-sm leading-relaxed text-slate-400">
              Synthetic scan loaded · 312,000 points · drone_2026_05_20.las. Suggest
              cleaning returns next.
            </p>
          </div>
        )}

        {messages.map((m, i) => (
          <MessageRow key={i} message={m} />
        ))}

        {pending && (
          <div className="border-b border-slate-800 px-4 py-3 text-xs text-slate-500">
            foreman is thinking…
          </div>
        )}

        {error && (
          <div className="m-4 rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        {messages.length === 0 && !pending && (
          <div className="flex flex-col gap-2 border-t border-slate-800 bg-slate-950/50 p-4">
            <span className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Suggested next actions
            </span>
            {SUGGESTED_ACTIONS.map((s) => (
              <button
                key={s}
                onClick={() => submit(s)}
                className="group flex items-center gap-2 rounded border border-slate-800 bg-slate-900 p-2 text-left text-sm transition-colors hover:border-brand-cyan/40 hover:bg-brand-cyan/5"
              >
                <Play className="h-3 w-3 shrink-0 text-slate-500 transition-colors group-hover:text-brand-cyan" />
                <span className="text-slate-300 group-hover:text-slate-100">{s}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        className="shrink-0 border-t border-slate-800 bg-slate-950 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={pending}
            rows={2}
            placeholder="Ask Foreman to clean, align, fit, or draft…"
            className="w-full resize-none rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 pr-10 text-sm text-slate-100 placeholder:text-slate-600 focus:border-brand-cyan focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={pending || !input.trim()}
            className="absolute bottom-2 right-2 rounded bg-slate-100 p-1.5 text-slate-900 transition-colors hover:bg-white disabled:opacity-30"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-600">
          <span>Shift+Enter for newline</span>
          <span>claude-sonnet-4-6</span>
        </div>
      </form>
    </aside>
  );
}

function MessageRow({ message }: { message: Message }) {
  const blocks = asBlocks(message.content);
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex flex-col gap-2 border-b border-slate-800 px-4 py-3",
        isUser ? "bg-slate-950" : "bg-slate-900/40",
      )}
    >
      <div className="flex items-center gap-2">
        <div
          className={cn(
            "flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px]",
            isUser
              ? "border-slate-700 bg-slate-800 text-slate-300"
              : "border-brand-cyan/40 bg-brand-shadow/30 text-brand-cyan",
          )}
        >
          {isUser ? "U" : "F"}
        </div>
        <span
          className={cn(
            "font-mono text-[10px] font-semibold uppercase tracking-wider",
            isUser ? "text-slate-500" : "text-brand-cyan",
          )}
        >
          {isUser ? "You" : "Foreman"}
        </span>
      </div>

      <div className="flex flex-col gap-2 pl-7">
        {blocks.map((b, idx) => {
          if (b.type === "text") {
            return b.text ? (
              <p key={idx} className="text-sm leading-relaxed text-slate-200">
                {b.text}
              </p>
            ) : null;
          }
          if (b.type === "tool_use") return <ToolUseRow key={idx} block={b} />;
          if (b.type === "tool_result") return <ToolResultRow key={idx} block={b} />;
          return null;
        })}
      </div>
    </div>
  );
}

function ToolUseRow({ block }: { block: ToolUseBlock }) {
  const args = Object.entries(block.input)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(", ");
  return (
    <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5 font-mono">
      <div className="mb-1.5 flex items-center gap-2">
        <Settings className="h-3 w-3 text-brand-cyan" />
        <span className="text-[10px] text-brand-cyan">TOOL: {block.name}</span>
        <Badge variant="success" className="ml-auto">
          <CheckCircle2 className="h-2.5 w-2.5" /> running
        </Badge>
      </div>
      {args && (
        <div className="pl-5 text-[11px] text-slate-400">
          <CornerDownRight className="mr-1 inline h-3 w-3 text-slate-600" />
          {args}
        </div>
      )}
    </div>
  );
}

function ToolResultRow({ block }: { block: ToolResultBlock }) {
  return (
    <div className="rounded border border-slate-800 bg-slate-900/40 p-2 font-mono text-[11px] text-slate-400">
      <span className="text-slate-600">↳ result </span>
      <span className="text-slate-300">{block.content}</span>
    </div>
  );
}
