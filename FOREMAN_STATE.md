# FOREMAN_STATE — what's actually built (as of 2026-05-22)

This is the **operational truth** about the Foreman codebase. `FOREMAN_HANDOFF.md` is the original spec; this is what shipped. If you're an agent picking up work, read this first, then go to the handoff for missing context.

---

## 1. The pitch in one paragraph

Foreman is a Cursor-style agent that walks an architect from a (synthetic) drone LIDAR scan to a dimensioned, firm-standards-conformant site-plan sheet. The agent loop is real (Claude Sonnet 4.6 via the Anthropic SDK, multi-turn tool calls, error recovery). The geometry is canned (no segmentation, no RANSAC, no wall fitting — pre-computed snapshot transitions). The Diff primitive renders before/after for every tool call; the user accepts or rejects each step. Three optional modes (`plan` / `teach`) and two views (`Foreman` / `Revit Side Panel`) extend the surface for an interview-quality demo.

---

## 2. Routes

| Path | Purpose |
|---|---|
| `/` | Landing page (light, marketing-style) with nav to demo / eval / writeup / GitHub |
| `/demo` | The three-pane app (LeftPane / Viewer / Chat). All interactive work happens here |
| `/eval` | Eval harness — 5 cases, parallel runner, trace viewer, pass/fail grid |
| `/writeup` | Single-page writeup with TL;DR, inline architecture SVG, decision-log table, eval section, competitive context |
| `/api/chat` (POST) | Server-side agent loop. Body: `{ messages, currentSnapshot, mode?, debug? }`. Response: `{ messages, debug? }` |
| `/api/eval/run` (POST) | Eval runner. Body: `{ caseIds?: string[] }`. Response: `{ results: CaseResult[] }` |

---

## 3. Real vs simulated boundary

| Real | Simulated |
|---|---|
| Claude Sonnet 4.6 reasoning + tool selection | Point-cloud filtering — categories just fade in the shader; the 312K points stay in GPU memory the whole time |
| Mode-aware system prompts (`PLAN_MODE_SYSTEM_SUFFIX`, `TEACH_MODE_SYSTEM_SUFFIX`) actually change agent behavior | Wall fitting — no RANSAC; `WALL_GEOMETRY` is a hard-coded 15×10m rectangle in `lib/agent/tools.ts` |
| Multi-turn tool-call loop, up to 6 rounds, abortable | Dimension placement — entries are stubs; outward projection happens at SVG render time in `SheetView.tsx` |
| Mode guards / error responses (`place_dimensions` on raw scan returns `{ok: false, error}`) | Point count drop (312K → 95K) — just constants `RAW_POINT_COUNT` / `CLEANED_POINT_COUNT` |
| Append-only snapshot history with undo (slice the stack) | "RMS residual: 7mm" — string literal |
| Plan-mode `propose_plan` tool: real schema, real validation, real plan rendering | Per-tool durations / latencies in the affected list — illustrative |
| Teach-mode `[TEACH-PRE]` / `[TEACH-POST]` prefix detection in client | The 4 dimension chains — computed at render time, not stored |
| Glossary auto-linker (first occurrence per assistant message) | Revit chrome — static SVG screenshots in `public/revit-chrome/` |
| Eval harness — real Anthropic calls, structural + LLM-judge + trace scorers | None of the eval cases mutate real state |
| 3D viewer with category-aware shader (real ~317K points rendered in r3f) | The 2D plan and SVG sheet are real renders of the canned wall data |

**The pattern:** *agent design is real, geometry processing is canned, every artifact downstream of the canned data is computed live.* This is the load-bearing framing for the interview — don't blur it.

---

## 4. File map (with what's load-bearing)

```
app/
├── page.tsx                # Landing (marketing)
├── demo/page.tsx           # Three-pane app shell — owns view/mode/debug/history state
├── eval/page.tsx           # Eval grid with trace drawer
├── writeup/page.tsx        # Writeup (server component, inline arch SVG)
└── api/
    ├── chat/route.ts       # Agent loop endpoint — accepts mode + debug, returns DebugTrace
    └── eval/run/route.ts   # Runs all 5 cases in parallel via Promise.all
lib/
├── agent/                  # ⭐ The hero of the demo
│   ├── system-prompt.ts    # SYSTEM_PROMPT — Foreman persona + firm KB inlined
│   ├── tools.ts            # TOOLS schemas + runTool dispatcher + canned transitions (WALL_GEOMETRY, EXTERIOR_DIMENSIONS)
│   ├── loop.ts             # runAgentLoop — model: claude-sonnet-4-6, max 6 rounds
│   ├── plan-mode.ts        # PLAN_MODE_SYSTEM_SUFFIX (appended when mode === "plan")
│   ├── plan-types.ts       # Plan / PlanStep types
│   ├── teach-mode.ts       # TEACH_MODE_SYSTEM_SUFFIX
│   └── debug-types.ts      # DebugRound / DebugTrace shapes for ?debug=1
├── firm-kb/
│   ├── pacific-coast.json  # The only firm KB. Naming, dim styles, sheet template, wall_fit
│   ├── schema.ts           # FirmKB type + loadPacificCoastKB()
│   └── glossary.json       # 12 AEC terms used by the teach-mode tooltips
├── scene/
│   ├── types.ts            # SceneSnapshot, AffectedItem, SceneMode
│   ├── states.ts           # initialSnapshot, WorkflowStep, stepFromSnapshot
│   ├── synth.ts            # ~317K-point synthetic cloud + CATEGORY tags (GROUND/BUILDING/TREE/NOISE)
│   ├── PointCloud.tsx      # r3f points + GLSL shader with per-category opacity uniforms, lerps each frame
│   ├── Viewer.tsx          # Branches on snapshot.mode: 3d_points → PointCloud, 2d_plan → PlanView, sheet → SheetView
│   ├── PlanView.tsx        # Top-down SVG plan (1m and 5m grids, wall polylines, N↑)
│   └── SheetView.tsx       # ARCH-D sheet with PCA titleblock, walls, exterior dim chains
├── ui/
│   ├── Chat.tsx            # ⭐ The center of UX gravity. Parses tool results, dispatches Diff/PlanCard/TeachCallout
│   ├── Diff.tsx            # Before/after preview, summary, affected list, accept/reject. Cmd+Enter / Esc
│   ├── PlanCard.tsx        # Plan-mode: numbered steps + rationales + edit/approve
│   ├── TeachCallout.tsx    # Amber "WHY THIS MATTERS" / cyan "WHAT JUST CHANGED"
│   ├── Glossary.tsx        # autoLinkGlossary + <GlossaryTerm> tooltip
│   ├── LeftPane.tsx        # Files / Data / Settings / History tabs, snapshot-aware
│   ├── RevitChrome.tsx     # View toggle target: ribbon + project browser + viewport SVGs + side-panel slot
│   ├── debug-console.ts    # logDebugTrace — pretty-prints DebugTrace to browser console
│   └── Badge/Button/Card/utils.tsx
└── eval/
    ├── types.ts            # EvalCase, CaseTrace, CaseResult
    ├── runner.ts           # runCase — replays tool calls under tracked snapshot
    ├── scorers/
    │   ├── structural.ts   # Pure deterministic checks (tool name, mode transition, affected count)
    │   ├── llm-judge.ts    # Claude judges output against rubric, returns {passed, reasoning}
    │   └── trace.ts        # Tool-call sequence predicates (firstToolFailed_thenRecover)
    └── cases/*.json        # 5 cases — scan-cleanup, dimension-exterior, titleblock-conformance, error-recovery, undo-correctness
public/
└── revit-chrome/*.svg      # Faux Revit chrome screenshots (ribbon, project-browser, viewport)
```

---

## 5. Contract anchors — DO NOT RENAME

If you change any of these names, everything else breaks. They're the API surface that's intentionally stable across all 5 enhancement layers.

**Tool names (used by agent prompts, eval cases, and Chat parsing):**
- `filter_ground`
- `extract_footprint_and_fit_walls`
- `place_dimensions`
- `propose_plan` (plan mode only)

**Tool result shape (`lib/agent/tools.ts`):**
```ts
type ToolResult =
  | { ok: true; diff: ToolDiff }     // execution tools
  | { ok: true; plan: Plan }          // propose_plan
  | { ok: false; error: string }
```

**Snapshot IDs produced by tools** (used by eval cases and undo logic):
- `snap-clean-1` (after filter_ground)
- `snap-walls-1` (after extract_footprint_and_fit_walls)
- `snap-sheet-1` (after place_dimensions)
- `snap-0` (initial)

**API request/response (`/api/chat`):**
```ts
// request
{ messages: MessageParam[], currentSnapshot: SceneSnapshot, mode?: AgentMode, debug?: boolean }
// response
{ messages: MessageParam[], debug?: DebugTrace, error?: string }
```

**Agent mode union (`lib/agent/loop.ts`):**
```ts
type AgentMode = "standard" | "plan" | "teach"
```

**System prompt exports:**
- `SYSTEM_PROMPT` from `lib/agent/system-prompt.ts` (the base)
- `PLAN_MODE_SYSTEM_SUFFIX` from `lib/agent/plan-mode.ts` (appended when mode === "plan")
- `TEACH_MODE_SYSTEM_SUFFIX` from `lib/agent/teach-mode.ts` (appended when mode === "teach")

**Teach mode prefixes** (parsed by `parseTeachPrefix` in Chat.tsx):
- `[TEACH-PRE]` — before tool call
- `[TEACH-POST]` — after tool result

**Firm KB loader:** `loadPacificCoastKB(): FirmKB` from `lib/firm-kb/schema.ts`

---

## 6. Debug streaming (?debug=1)

Open `/demo?debug=1` (or click the Bug toggle in the top bar) to stream every Anthropic round-trip into the browser console.

Each turn logs a banner with mode + user text + total latency + total tokens, then a collapsible group per round containing:

- **request** — exact system prompt sent (with KB inlined), tool schemas, full message history
- **response** — content blocks, stop_reason, usage (input/output tokens), latency
- **tool executions** — per-tool input, full `ToolResult`, and duration (server-side `runTool` time)

The debug payload comes from `runAgentLoop({ debug: true })` in `lib/agent/loop.ts` (returns `{ messages, debug?: DebugTrace }`) and renders via `logDebugTrace` in `lib/ui/debug-console.ts`. The DEBUG badge appears in the chat header when streaming is on.

The header toggle survives across the standard/plan/teach mode switch and the Foreman/Revit view switch.

---

## 7. How to extend safely

### Add a new firm KB
1. Drop `lib/firm-kb/<firm-slug>.json` matching `FirmKB` type in `schema.ts`
2. Add a loader in `schema.ts`
3. Update `SYSTEM_PROMPT` builder if you want it firm-aware at runtime (today it's hard-coded to PCA)

### Add a new execution tool
1. Add a `runMyTool(ctx, input): ToolResult` function in `lib/agent/tools.ts`
2. Append a schema to `TOOLS`
3. Add a `case "my_tool":` in the `runTool` switch
4. Add a sentence to `SYSTEM_PROMPT` so Claude knows when to use it
5. If the tool mutates the scene, ensure the `after` snapshot has a unique `id` and the correct `mode`
6. Add eval cases that exercise it

### Add a new mode
1. Create `lib/agent/<mode>-mode.ts` exporting a `*_SYSTEM_SUFFIX`
2. Widen `AgentMode` in `lib/agent/loop.ts` and add an else-if branch
3. Update the `Mode:` toggle in `app/demo/page.tsx` (a single array literal)
4. If the mode introduces a new content shape (like plan mode's plans), update `parseToolResult` in `lib/ui/Chat.tsx` and add a render branch in `MessageRow`

### Add a new view
1. Add a new layout component in `lib/ui/`
2. Widen `View` type in `app/demo/page.tsx` and add a body branch
3. Update `ViewToggle` to include the new option

### Make the 3D viewer truly geometry-aware (the next obvious gap)
Today `synth.ts` generates 317K points client-side; the shader fades categories but the underlying points don't change. To make `filter_ground` literally remove ground points: tag the buffer geometry with the same `category` attribute, then in PointCloud add a draw-range that excludes faded categories. Higher leverage: have the tool result optionally carry a deterministic seed/mask so the client can re-generate "the cleaned cloud" rather than fade. The current fade-only approach is intentional (canned-by-design framing), but if you take it further, update this doc.

---

## 8. Known gaps and caveats

- **Viewer is fade-only, not points-aware.** See above. Intentional but worth understanding before pitching.
- **WALL_GEOMETRY is hard-coded** for a 15×10m centered orthogonal building. Any other building shape breaks the SheetView's outward-normal projection (dim labels would land inside the wall).
- **Single firm KB.** Pacific Coast Architects is the only one. The schema supports any number, the runtime doesn't.
- **No streaming responses.** `/api/chat` is request/response, not SSE. Live demo latency depends entirely on the agent loop's wall-clock time.
- **No persistence.** History is in-memory `useState`. Refresh = back to raw scan.
- **Chat shows one pending diff/plan at a time.** If the agent emits multiple tool_uses in one turn, only the most recent is rendered as a Diff; older ones are auto-consumed without UI. Plan-mode is the only path that would do this and it emits one per turn by design.
- **`onRejectDiff` is a no-op.** The Diff just disappears; the assistant message stays. No follow-up prompt is sent to the agent. If you want "the agent learns from rejection," wire it.
- **Plan-mode "Edit plan" is a JSON textarea.** No structured step editor.
- **Revit side-panel is screenshots, not a re-implementation.** This is by design and is the talking point; do not "improve" it into a real Revit clone.
- **`lucide-react` `Map` icon shadows global `Map`.** Always alias on import (`Map as MapIcon`).
- **Eval LLM-judge cases will fail without `ANTHROPIC_API_KEY`.** `undo-correctness` passes deterministically without it.
- **Worktrees from the parallel agent build are still on disk** at `.claude/worktrees/agent-*` (gitignored). Remove with `git worktree remove .claude/worktrees/agent-<id>` if you want a clean workspace.

---

## 9. Stack pins (locked unless there's a reason)

| Piece | Choice | Note |
|---|---|---|
| Framework | Next.js 16.2.6 + App Router + Turbopack | AGENTS.md note: don't trust your training-data knowledge of Next, read `node_modules/next/dist/docs/` |
| Runtime | Node (Edge unsupported because of Anthropic SDK) | All `/api/*` routes set `runtime = "nodejs"` |
| LLM | `claude-sonnet-4-6` via `@anthropic-ai/sdk` | Latency budget for live demo |
| 3D | `three` + `@react-three/fiber` + `@react-three/drei` | No Potree |
| Styling | Tailwind 4 + custom slate/brand-cyan palette | `font-mono` for labels, sans for prose |
| Icons | `lucide-react` | Watch the `Map` shadow |
| Types | TS strict | `resolveJsonModule: true` is on |

---

## 10. Commit log shape (for context)

The build was done in this order:

1. `Day 1: viewer skeleton + chat wire test` — Next scaffold + r3f point cloud + echo-tool chat
2. `Day 2 hygiene: UI primitives, diff component, theme + scene state` — slate/brand-cyan palette, Diff, scene state machine, three-pane layout
3. `Day 2 foundation: agent loop + 3 LIDAR tools + Diff in Chat` — system prompt, tools, loop, firm KB, Diff wired in chat
4. `Merge A: eval harness at /eval` — 5 cases, scorers, /eval route
5. `Merge D: Revit side-panel skin` — View toggle, faux chrome, compact Diff
6. `Merge B: plan mode` — propose_plan tool, PlanCard, Mode toggle
7. `Add C: teach mode` — pre/post callouts, glossary tooltips
8. `Add E: writeup at /writeup` — decision log, architecture diagram
9. `Snapshot-aware Viewer: fade categories then mode-switch to Plan / Sheet` — Options 2+3
10. `Chat: persistent contextual suggestions above input` — suggestions stay visible per-snapshot
11. `Debug streaming: ?debug=1 flag + header toggle` — full agent trace to console

---

## 11. What to read next

- **`FOREMAN_HANDOFF.md`** — the original spec. Section 2 (why this shape) and Section 6 (the writeup outline) are the parts that haven't been overtaken by this doc.
- **`ForemanBuildPrompts.md`** — placeholder (intentionally empty in the working tree).
- **`AGENTS.md`** — short pointer file with two warnings (Next docs + `references/` gitignore).
- The interview plan that produced items A–E lives in the conversation history, not in the repo. It is captured by Section 3 of the writeup at `/writeup` and the decision-log table there.
