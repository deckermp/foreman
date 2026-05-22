/**
 * Browser-side pretty-printer for the DebugTrace returned by /api/chat when
 * debug mode is on. Designed to be readable in DevTools without being noisy.
 *
 * Uses console.groupCollapsed liberally so the user can drill into any round
 * without drowning in JSON on first glance.
 */

import type { DebugTrace } from "@/lib/agent/debug-types";

const STYLES = {
  bannerOn:
    "background: #0e7490; color: white; padding: 2px 8px; border-radius: 3px; font-weight: 600;",
  bannerOff:
    "background: #475569; color: white; padding: 2px 8px; border-radius: 3px;",
  label: "color: #94a3b8; font-weight: 400;",
  hot: "color: #67e8f9; font-weight: 600;",
  warn: "color: #fbbf24; font-weight: 600;",
  ok: "color: #4ade80; font-weight: 600;",
  err: "color: #f87171; font-weight: 600;",
  dim: "color: #64748b;",
  mono: "font-family: ui-monospace, SFMono-Regular, monospace; color: #cbd5e1;",
};

function ms(n: number) {
  return n < 1000 ? `${n}ms` : `${(n / 1000).toFixed(2)}s`;
}

export function logDebugTrace(trace: DebugTrace, userText: string) {
  const tokSum = trace.totalTokens.input + trace.totalTokens.output;
  console.groupCollapsed(
    `%c FOREMAN %c ${trace.mode} %c ${userText.slice(0, 60)} %c ${ms(trace.totalLatencyMs)} · ${trace.rounds.length} round${trace.rounds.length === 1 ? "" : "s"} · ${tokSum} tok`,
    STYLES.bannerOn,
    STYLES.warn,
    STYLES.mono,
    STYLES.dim,
  );

  console.log(
    "%csnapshot in",
    STYLES.label,
    {
      id: trace.initialSnapshot.id,
      mode: trace.initialSnapshot.mode,
      pointCount: trace.initialSnapshot.pointCount,
      description: trace.initialSnapshot.description,
    },
  );

  trace.rounds.forEach((r) => {
    const toolNames = r.toolExecutions.map((t) => t.name).join(", ") || "—";
    console.groupCollapsed(
      `%c round ${r.round} %c ${ms(r.response.latencyMs)} · ${r.response.usage.input_tokens}→${r.response.usage.output_tokens} tok · stop:${r.response.stop_reason} · tools:[${toolNames}]`,
      STYLES.hot,
      STYLES.dim,
    );

    // --- Request side ---
    console.groupCollapsed("%c request (sent to Anthropic)", STYLES.label);
    console.log("%cmodel    %c%s", STYLES.dim, STYLES.mono, r.request.model);
    console.groupCollapsed(
      "%csystem prompt (%d chars)",
      STYLES.dim,
      r.request.system.length,
    );
    console.log("%c%s", STYLES.mono, r.request.system);
    console.groupEnd();
    console.log(
      "%ctools (%d)",
      STYLES.dim,
      r.request.tools.length,
      r.request.tools,
    );
    console.log(
      "%cmessages (%d)",
      STYLES.dim,
      r.request.messages.length,
      r.request.messages,
    );
    console.groupEnd(); // request

    // --- Response side ---
    console.groupCollapsed("%c response (from Anthropic)", STYLES.label);
    r.response.content.forEach((block, i) => {
      if (block.type === "text") {
        console.log(`%c[text ${i}]`, STYLES.label, block.text);
      } else if (block.type === "tool_use") {
        console.log(
          `%c[tool_use ${i}] %c${block.name}%c id=${block.id}`,
          STYLES.label,
          STYLES.hot,
          STYLES.dim,
          block.input,
        );
      } else {
        console.log(`%c[${block.type} ${i}]`, STYLES.label, block);
      }
    });
    console.log(
      "%cusage    %cin:%d out:%d",
      STYLES.dim,
      STYLES.mono,
      r.response.usage.input_tokens,
      r.response.usage.output_tokens,
    );
    console.groupEnd(); // response

    // --- Tool execution side (server-side runTool) ---
    if (r.toolExecutions.length > 0) {
      console.groupCollapsed(
        "%c tool executions (server-side runTool)",
        STYLES.label,
      );
      r.toolExecutions.forEach((ex) => {
        const status = ex.result.ok ? "ok" : "ERROR";
        const statusStyle = ex.result.ok ? STYLES.ok : STYLES.err;
        console.groupCollapsed(
          `%c${ex.name}%c ${ms(ex.durationMs)} %c${status}`,
          STYLES.hot,
          STYLES.dim,
          statusStyle,
        );
        console.log("%cinput ", STYLES.dim, ex.input);
        console.log("%cresult", STYLES.dim, ex.result);
        if (ex.result.ok && "diff" in ex.result) {
          console.log("%csummary", STYLES.dim, ex.result.diff.summary);
          console.log(
            "%cbefore",
            STYLES.dim,
            ex.result.diff.before,
          );
          console.log("%cafter ", STYLES.dim, ex.result.diff.after);
        }
        console.groupEnd();
      });
      console.groupEnd(); // tool executions
    }

    console.groupEnd(); // round
  });

  console.groupEnd(); // banner
}

export function logDebugBanner(enabled: boolean) {
  if (enabled) {
    console.log(
      "%c FOREMAN DEBUG %c streaming Anthropic round-trips to console. Click any group to expand. Disable with the toolbar toggle or by removing ?debug=1 from the URL.",
      STYLES.bannerOn,
      STYLES.dim,
    );
  } else {
    console.log(
      "%c FOREMAN DEBUG OFF %c set ?debug=1 (or use header toggle) to stream agent round-trips here.",
      STYLES.bannerOff,
      STYLES.dim,
    );
  }
}
