<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# References directory

`references/` (gitignored) holds AI Studio Build exports used as **visual targets only**. Do not import from it; the entries are Vite + react-router and will not run in this Next App Router project.

# Read this first

For the current state of the codebase — what's built, what's real vs canned, contract anchors you must not break, debug flags, and how to extend safely — read **`FOREMAN_STATE.md`** before writing any code. It supersedes `FOREMAN_HANDOFF.md` (the original spec) wherever the two disagree; the handoff is still authoritative for product framing and interview context.

# Debug streaming

`/demo?debug=1` (or the Bug toggle in the top bar) streams every Anthropic round-trip to the browser console — system prompt, tools, messages, response content, tool inputs/results, token usage, latency. Use it whenever you're changing the agent loop or a tool result shape; the trace shows exactly what Claude sees.
