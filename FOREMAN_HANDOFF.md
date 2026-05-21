# Foreman — Claude Code Handoff

**One-line:** A Cursor-style agent that walks an architect from a (synthetic) drone LIDAR scan to a dimensioned as-built site plan. Demo + writeup. Built as the application artifact for the **Member of Technical Staff role at SketchPro.ai**.

**Tagline:** *The AI foreman that walks your scan into a documented as-built.*

**Status when this doc was written (2026-05-20):** Plan locked, spec frozen, no code yet. Ready to scaffold Day 1 in a fresh Claude Code session inside a new public repo named `foreman`.

---

## 1. Mission

Ship a **v0 in 5 working days** that demonstrates Decker can:

1. Design an **agent loop** (tool surface, reasoning, state) for a domain SketchPro cares about
2. Mirror SketchPro's actual shipping pattern: **preview → diff → accept**, every action reversible, firm-standards-aware
3. Bridge a real personal narrative (drone LIDAR work at Crossflight) to SketchPro's wedge (Revit-native documentation)
4. Write the **technical post they wish existed** for their own recruiting — filling a public engineering-content vacuum

The v0 ships a working demo + draft writeup. Decision on v1 (Loom video, polished writeup, full tool set, public LinkedIn launch) gets made *after* application/interview response, not before.

**Constraint:** Decker is tutoring 30 hrs/week, mentally fatigued, runway-pressured. Budget ~25 productive hours/week. 5 working days = roughly 1.5 calendar weeks of real time. **Perfectionism is the enemy. Ship the demo path, not the edge cases.**

---

## 2. Why this shape (context for the agent picking this up)

**SketchPro reality (confirmed via research, May 2026):**

- **Product:** Native Revit add-in (.NET, 2023–2026). LLM + tool calls executing documentation tasks: dimensioning, tagging, schedules, sheet org, QA/QC.
- **Differentiator:** A per-firm **AI Knowledge Base** encoding naming conventions, dim styles, sheet templates. The agent's output is firm-specific.
- **Eval strategy:** They sidestep "is this drawing correct" by making every action a **previewed, reviewable, reversible Revit transaction**. Architect-in-the-loop is the eval.
- **Customers:** 10 Design, Little, RAMSA, SOM, HW. Enterprise sales motion, two-week paid pilots.
- **Funding:** ~$5M from Khosla + Neo + MVP. Seed-stage, technical-founder bet.
- **Founders:** Andre Turati (Stanford EE/CS, ex-Mem), Julian Londono (Cornell, ex-Google), Cesar Ramos (ex-Meta).
- **Job rec explicitly mentions:** agent context design, tool design, reasoning loops, multimodal reasoning over 2D/3D, eval systems, firm-standards adherence. Foreman demos every one of these.

**LIDAR/point-cloud honesty:** SketchPro's product does NOT touch point clouds today. Scan-to-BIM is adjacent — the upstream pipeline that produces the models SketchPro Copilot documents. **We are explicitly framing Foreman as "the upstream workflow SketchPro doesn't yet own,"** not as a duplicate of their current surface. That framing is load-bearing — don't drift away from it.

**Why this is defensible despite being adjacent:**
- Decker actually has the Crossflight drone-LIDAR-surveying experience. No other applicant has this origin story.
- The hero of the demo is the **agent loop architecture** (their actual wedge), not point cloud processing.
- A clean writeup of agent design for AEC fills a vacuum — SketchPro publishes almost nothing technical, unlike competitor ArchiLabs.

**Competitors to namecheck in the writeup (proves competitive awareness):** Swapp, ArchiLabs, Glyph (Chaos/EvolveLab), Augmenta, Hypar.

---

## 3. Stack decisions (locked)

| Decision | Choice | Why |
|---|---|---|
| Framework | Next.js 15 + TS + Tailwind | Matches Decker's Crystal Springs project; fast Vercel/Railway deploy; MDX for writeup |
| 3D viewer | three.js / react-three-fiber, no Potree for v0 | Potree LOD is the slow part to wire up. A flat point cloud of ~300K points renders fine in r3f. Add Potree later if needed. |
| LLM | Anthropic Claude Sonnet 4.6 via Anthropic SDK | Excellent tool use, cheap, fast enough for live demo. Use `claude-sonnet-4-6`. |
| Sheet rendering | SVG (React components) | Inspectable, no canvas state, screenshots well, embeds in writeup. |
| GIS overlay | Skip for v0 | Not required for the demo path. Add in v1 if needed. |
| Point cloud data | **Synthetic** (generated in-browser) | Full control, no licensing, always looks right, agent loop stays the hero |
| Hosting | Railway | Matches Crystal Springs pattern |
| Repo | New PUBLIC GitHub repo `foreman`, separate from Pythea | Clean history, public from day 1 |

**Anti-decisions (do NOT do these):**
- ❌ Real point cloud ML / segmentation / RANSAC plane fitting — fake all of it with pre-computed states
- ❌ Real Revit integration — out of scope, that's their actual product
- ❌ PDF export — SVG download is enough for v0
- ❌ Multi-firm KB — one firm ("Pacific Coast Architects") is enough
- ❌ Authentication, accounts, persistence — single-session in-memory state
- ❌ Mobile responsive — desktop demo only
- ❌ Tests beyond smoke tests — this is a demo, not a product

---

## 4. Repo layout

```
foreman/
├── README.md
├── package.json
├── next.config.mjs
├── tsconfig.json
├── tailwind.config.ts
├── .env.example                    # ANTHROPIC_API_KEY
├── app/
│   ├── layout.tsx
│   ├── page.tsx                    # landing: pitch + demo CTA + writeup link
│   ├── demo/
│   │   └── page.tsx                # the three-pane app
│   ├── writeup/
│   │   └── page.tsx                # MDX writeup
│   └── api/
│       └── chat/
│           └── route.ts            # agent loop endpoint (streaming)
├── lib/
│   ├── agent/
│   │   ├── system-prompt.ts        # the agent's instructions
│   │   ├── tools.ts                # tool schemas (Anthropic format)
│   │   └── loop.ts                 # multi-turn tool-call orchestration
│   ├── scene/
│   │   ├── Viewer.tsx              # three.js / r3f viewer
│   │   ├── PointCloud.tsx          # point cloud mesh
│   │   ├── PlanView.tsx            # 2D plan view (SVG)
│   │   ├── synth.ts                # synthetic point cloud generator
│   │   └── states.ts               # named state snapshots
│   ├── firm-kb/
│   │   ├── schema.ts
│   │   └── pacific-coast.json      # one firm's standards
│   ├── docs/
│   │   ├── SheetRenderer.tsx       # SVG sheet rendering
│   │   ├── Titleblock.tsx
│   │   └── Dimensions.tsx
│   └── ui/
│       ├── Diff.tsx                # THE CRITICAL PRIMITIVE
│       ├── Chat.tsx
│       └── Inspector.tsx
├── content/
│   └── writeup.mdx                 # the writeup
└── data/
    └── states/                     # pre-computed state JSON if needed
```

---

## 5. Day-by-day plan with acceptance criteria

### Day 1 — Scaffolding + viewer skeleton

**Goal:** A user can open the app, see a three-pane layout, see a synthetic point cloud rendered in three.js, and send a chat message that triggers a hello-world tool call.

**Tasks:**
- [ ] `npx create-next-app@latest foreman --typescript --tailwind --app`
- [ ] Add `@anthropic-ai/sdk`, `three`, `@react-three/fiber`, `@react-three/drei`, `zod`
- [ ] Public repo on GitHub, push initial commit
- [ ] Three-pane layout in `app/demo/page.tsx`: viewer (60%) | chat (25%) | inspector (15%)
- [ ] `lib/scene/synth.ts`: generate ~300K points
  - Ground plane: 200K points scattered across 100×100m, z ∈ [-0.1, 0.1] with mild noise
  - Building: 50K points forming a box (15×10×4m) with a pitched roof
  - Trees: 30K points in ~30 clusters (cone-ish distributions)
  - Noise: 20K random points in the volume
  - Returns `Float32Array` of positions + `Float32Array` of intensities
- [ ] `lib/scene/PointCloud.tsx`: r3f point cloud mesh with a fragment shader that colors by height (low=brown, mid=green, high=blue)
- [ ] `app/api/chat/route.ts`: minimal Anthropic SDK call with one fake tool `echo(message: string)` to prove the wire works
- [ ] `lib/ui/Chat.tsx`: input box + message list, calls `/api/chat`, displays tool calls inline

**Acceptance:** Open `/demo`, see a 3D point cloud, send "say hi back," watch the agent invoke `echo` and respond. Commit pushed.

---

### Day 2 — Diff primitive + firm KB + tool framework

**Goal:** The diff UI primitive is built and reusable. The agent can call a tool, the result renders as a diff, user accepts → state mutates.

**Tasks:**
- [ ] `lib/ui/Diff.tsx` — the most important component in the codebase. Props:
  ```ts
  type DiffProps = {
    before: SceneSnapshot      // renderable state
    after: SceneSnapshot
    summary: string             // plain-language: "Dropped 210K ground points; 95K remain."
    affected: AffectedItem[]    // structured list for the inspector
    onAccept: () => void
    onReject: () => void
  }
  ```
  Renders: side-by-side mini-viewers (or one viewer with a slider/toggle) + summary text + affected list + accept/reject buttons. The user is supposed to *look at* the diff before clicking accept — make the visual delta obvious.
- [ ] `lib/agent/tools.ts` — Anthropic tool schema definitions for all v0 tools (even if not implemented yet — the schema is enough to start)
- [ ] `lib/agent/loop.ts` — multi-turn tool-call orchestration. Standard pattern: send message → if `stop_reason === "tool_use"`, execute tool, send tool_result, loop until `end_turn`.
- [ ] Tool execution: each tool returns `{ before, after, summary, affected }`. State machine: agent proposes diff → user accepts → state advances. Rejected diffs don't mutate state. Undo button on every accepted state.
- [ ] `lib/firm-kb/schema.ts` + `pacific-coast.json`:
  ```json
  {
    "firm_name": "Pacific Coast Architects",
    "naming_conventions": {
      "sheet_prefix": "PCA",
      "dimension_layer": "A-DIMS-EXT"
    },
    "dimension_styles": {
      "exterior": { "offset_mm": 1500, "text_height_mm": 2.5, "arrow_style": "tick", "chain": true },
      "interior": { "offset_mm": 600, "text_height_mm": 2.0, "arrow_style": "arrow", "chain": false }
    },
    "tag_styles": {
      "door": { "shape": "circle", "prefix": "D" },
      "window": { "shape": "hexagon", "prefix": "W" }
    },
    "sheet_template": {
      "size": "ARCH-D",
      "titleblock": { "logo": "PCA", "firm_address": "1 Market St, San Francisco" },
      "north_arrow": true
    }
  }
  ```

**Acceptance:** Implement ONE tool end-to-end (e.g., `filter_ground`). User types "clean the point cloud," agent invokes the tool, diff renders with before (300K points) and after (90K points), summary reads "Dropped 210K ground points; 90K remain." User clicks accept, viewer updates. Click undo, viewer reverts. The pattern is locked in for the rest of the tools.

---

### Day 3 — Three flagship tools

**Goal:** The "perfect demo path" works end-to-end with three tools: ground filter, footprint+walls extraction, exterior dimensioning.

**Tools (all canned — the agent thinks it's doing real work, but the outputs are pre-computed):**

1. **`filter_ground`** (Day 2 already did this)
   - Drops ground-plane points based on z-threshold
   - Before: 300K, After: ~95K
   - Visually dramatic — the ground disappears, building + trees remain
   - In v0: implement with a real z-threshold filter on the synthetic data (it's not ML, it's just a threshold). This is the one place "real" is easier than canned.

2. **`extract_footprint_and_fit_walls`**
   - Takes the cleaned point cloud, returns a footprint (4 walls) + the wall positions
   - **Canned:** the synthetic building has known coordinates; the tool just returns those
   - **Effect:** viewer transitions from 3D point cloud to 2D plan view (top-down SVG with 4 walls). Use a smooth animation if cheap, snap-transition if expensive.
   - Affected items: 4 walls, with their lengths and angles

3. **`place_dimensions`**
   - Takes the walls + a firm KB, produces SVG dimension annotations
   - **Real:** generate the SVG from the wall coords and the KB style
   - Effect: dimension lines + numbers appear on the plan view, styled per Pacific Coast Architects spec (offset 1500mm, tick arrows, chain dimensions)

**Tasks:**
- [ ] Implement the three tools as TypeScript functions in `lib/agent/tools.ts`
- [ ] Update `lib/scene/Viewer.tsx` to switch between 3D point cloud mode and 2D plan view mode based on state
- [ ] Update system prompt to know about all three tools and what order they typically run

**Acceptance:** Run the demo script from top to bottom (filter → extract → dimension), all three diffs render correctly, all three accepts mutate state correctly, undo works at each step.

---

### Day 4 — Sheet rendering + writeup draft

**Goal:** A real construction-doc-looking sheet ships at the end of the demo. The writeup draft exists.

**Tasks:**
- [ ] `lib/docs/SheetRenderer.tsx` — SVG sheet at ARCH-D proportions (36×24 in / 914×610 mm). Renders titleblock from firm KB, plan view (scaled), dimensions, north arrow, scale bar.
- [ ] `lib/docs/Titleblock.tsx` — firm logo (use a simple SVG text mark), project name, sheet number (PCA-001), date, scale
- [ ] Final tool: `generate_sheet()` — bundles the plan + dimensions into a sheet layout. Returns the sheet as a renderable diff.
- [ ] `export_svg()` — final tool, downloads the sheet as SVG
- [ ] Update system prompt with the full tool list and the typical workflow
- [ ] Polish the "perfect demo path" so it runs flawlessly in <90 seconds
- [ ] **Writeup draft** in `content/writeup.mdx`, ~1500 words. Sections:
  1. **The problem with AI in AEC.** Why most "AI for architecture" demos fail the architect-in-the-loop test.
  2. **Architect-in-the-loop is the only honest eval.** SketchPro figured this out: preview, review, reversible. Why this is correct.
  3. **A diff is a contract.** Tool surface design — every tool produces `{before, after, summary, affected}`. Why this matters for trust and debugging.
  4. **Where domain knowledge lives.** The firm KB problem. Why firm standards have to be data, not prompt engineering.
  5. **What CAD agents can learn from Cursor.** UX patterns: scoped context, surgical edits, preview/diff/accept, undo.
  6. **What I'd build next at SketchPro.** Three concrete suggestions. (This is the interview hook.)
- [ ] Namecheck Swapp, ArchiLabs, Glyph, Augmenta in the writeup to show competitive awareness
- [ ] Reference the AEC Magazine "agentic future of BIM" piece if it fits naturally

**Acceptance:** Demo runs end-to-end and produces a downloadable SVG sheet that looks like a real (if simplified) construction document. Writeup draft is ~1500 words, readable, no placeholders.

---

### Day 5 — Landing + deploy + application

**Goal:** Public, live, linkable, in Decker's hand for the application.

**Tasks:**
- [ ] `app/page.tsx` — landing: hero (one-liner + tagline) + 60-second loom embed (optional, can defer) + "Try the demo" CTA + "Read the writeup" link + footer with Decker's contact
- [ ] Deploy to Railway. Set `ANTHROPIC_API_KEY` env var. Verify it works against production URL.
- [ ] README on GitHub: what it is, why it exists, link to deployed demo and writeup, stack, run-locally instructions
- [ ] Update application materials with the demo URL
- [ ] Recruiter ping with the URL

**Acceptance:** A stranger can visit the deployed URL, click "Try the demo," complete the demo flow, and click through to the writeup. Decker has the URL in his application packet.

---

## 6. Code patterns that matter

### System prompt (lib/agent/system-prompt.ts)

```
You are Foreman, an AI copilot that helps architects walk a project from raw
drone LIDAR scan to a documented as-built site plan. You operate in three acts:
scan ingest, model build, and documentation.

You have access to a set of tools. Every tool produces a diff (before/after,
summary, affected items) that the user reviews and accepts before state changes.
Never claim work is done before the user has accepted the diff.

The user works at Pacific Coast Architects. Their firm standards are loaded as
firm_kb. All dimensioning, tagging, sheet, and naming output must conform to
firm_kb — never invent styles.

Be terse. Suggest the next obvious step after each acceptance. If the user
asks for something out of scope or out of order, explain what's possible and
propose the closest in-scope action.

Never apologize. Never narrate your thinking. Call tools, summarize results,
suggest next steps.
```

### Tool shape (lib/agent/tools.ts)

Use Anthropic tool format. Each tool has:
- `name`: snake_case
- `description`: tells the model when to use it
- `input_schema`: JSON schema for params
- An implementation that returns `{ before, after, summary, affected }`

Example:
```ts
{
  name: "filter_ground",
  description: "Drops ground-plane points from the current scan. Use early in the cleanup workflow after scan ingest.",
  input_schema: {
    type: "object",
    properties: {
      z_threshold_m: { type: "number", description: "Points below this elevation (meters) are dropped. Default 0.3." }
    }
  }
}
```

### State machine

State is a sequence of `SceneSnapshot`s. Each accepted diff appends a new snapshot. Undo pops to the previous. The agent only sees the current snapshot's *summary*, not the raw geometry — it reasons about the state in natural language.

```ts
type SceneSnapshot = {
  id: string
  description: string                // "Cleaned point cloud, 95K points, building + trees remain"
  mode: "3d_points" | "2d_plan" | "sheet"
  data: PointCloudData | PlanData | SheetData
}
```

### Why the agent sees descriptions, not geometry

This is the critical agent-design insight: **the LLM is not good at reasoning over raw point coordinates.** It IS good at reasoning over natural-language descriptions of state. So the tools convert geometry → descriptions for the agent's context, and the agent's tool calls convert intents → operations on geometry. The diff renders both for the human.

Call this out explicitly in the writeup — it's a genuine insight worth a section.

---

## 7. The "perfect demo" script (memorize for live demos + Loom)

```
[scene: empty viewer, chat ready]

User: "Ingest the survey scan."
Agent: [calls ingest_scan() — Day 1 fakes this by just loading the synthetic cloud]
       → 300K points appear
       → "Loaded 312,000 points from drone_2026_05_20.las. Suggest filtering ground returns next."

User: "Clean it — drop ground returns and trees."
Agent: [calls filter_ground(), then filter_vegetation() if implemented; for v0 just filter_ground]
       → diff: 312K → 95K, "Dropped 217,000 ground points."
       → [accept]
       → "Cleaned scan ready. Want me to extract the building footprint?"

User: "Yes — extract the footprint and fit walls."
Agent: [calls extract_footprint_and_fit_walls()]
       → diff: viewer transitions to 2D plan, 4 walls appear
       → "Detected 4 exterior walls, footprint 15.0m × 10.0m. Ready to document."
       → [accept]

User: "Generate a site plan sheet, dimension the exterior per our standards."
Agent: [calls generate_sheet(), then place_dimensions(style='exterior')]
       → diff: full ARCH-D sheet with PCA titleblock, plan, exterior dimensions, north arrow
       → [accept]

User: "Export."
Agent: [calls export_svg()]
       → SVG file downloads

[total: 5 turns, ~90 seconds]
```

If the agent goes off-script during a live demo, *don't fight it* — the architect-in-the-loop pattern means you (the demoer) can always reject a bad diff and ask again. That itself is a feature.

---

## 8. Writeup distribution plan (for v1, but draft Day 4)

**LinkedIn post angle (v1 only — don't post for v0):**

> Spent 2 weeks building Foreman — a Cursor-style agent that walks an architect from drone LIDAR scan to dimensioned as-built site plan. Every action previewed, reversible, gated against firm standards.
>
> Built it because the AEC industry has $100B of documentation drudgery and almost nobody is talking publicly about how an agent should *actually think* about CAD.
>
> Three things I learned:
> 1. Architect-in-the-loop isn't a cop-out, it's the only honest eval
> 2. A diff is a contract — every tool has to produce one
> 3. The firm KB is where the real moat lives
>
> Demo: [link]
> Writeup: [link]
> Code: [link]

**Twitter angle:** Same beats, broken into a thread of 4-6 tweets, each with a screenshot.

**Don't:** Pitch this as a startup. Pitch it as a thought exercise / portfolio artifact for the SketchPro role. Tag SketchPro and Andre Turati only if it feels organic.

---

## 9. Risks & mitigations

| Risk | Mitigation |
|---|---|
| three.js viewer looks like a toy | Spend Day 1 morning getting the point cloud LOOKING right before anything else. Height-gradient color, antialiasing, decent camera controls. If it looks bad, the whole demo's credibility is dead. |
| Agent goes off-script in live demo | Architect-in-the-loop is the eval. Reject and re-prompt. This is *consistent with the thesis*, not a failure. |
| Anthropic API down during demo | Record a Loom in v1 as backup. For v0, demo locally with a stable connection. |
| Day 4 writeup gets sloppy | Outline first, write second. Use the section headers from §5 Day 4 as the spine. Don't try to be clever — be clear. |
| Scope creep (the original sin) | If you find yourself adding a tool not in §5, stop. Add it to a `V1_BACKLOG.md` instead. The 5-day budget is non-negotiable. |
| Synthetic point cloud feels fake | Add believable details: ~5% noise points, slight intensity variation, a couple of "obstruction" clusters (cars? equipment?) that the agent comments on. Don't oversell — call it "synthetic" in the writeup honestly. |

---

## 10. What's intentionally out of scope (do NOT build these)

- ❌ Real point cloud ML, segmentation, RANSAC, plane fitting
- ❌ Real Revit integration (that's SketchPro's actual product)
- ❌ PDF export
- ❌ Authentication, accounts, persistence
- ❌ Multiple firm KBs / KB editor
- ❌ Multiple scans / project management
- ❌ Mobile responsive
- ❌ Tests beyond smoke tests
- ❌ Streaming agent responses (nice-to-have, not required for v0 demo)
- ❌ GIS overlay / Mapbox tiles
- ❌ Vegetation removal as a separate tool (folded into filter_ground for v0)
- ❌ Door/window tagging (folded out of v0; add for v1 if needed)
- ❌ Detecting openings (folded into wall extraction for v0)

Every one of these is a *good v1 candidate.* None of them belongs in v0.

---

## 11. First commands to run

```bash
# Create the repo
cd ~/  # or wherever you keep code
npx create-next-app@latest foreman --typescript --tailwind --app --no-src-dir --import-alias "@/*"
cd foreman

# Add deps
npm install @anthropic-ai/sdk three @react-three/fiber @react-three/drei zod
npm install -D @types/three

# Initialize git + push public
git init
git add -A
git commit -m "Initial scaffold"
gh repo create foreman --public --source=. --push

# Env
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env.local
echo ".env.local" >> .gitignore

# Run
npm run dev
```

Then open a fresh Claude Code session in the `foreman/` directory and paste this:

> Read FOREMAN_HANDOFF.md (copy from ~/Documents/pythea-workspace/FOREMAN_HANDOFF.md). Start Day 1. Build the scaffolding, synthetic point cloud generator, three.js viewer, and hello-world tool call per the acceptance criteria. Commit when Day 1 acceptance is met.

---

## 12. Key research sources (for the writeup + interview prep)

- SketchPro homepage — https://sketchpro.ai/
- SketchPro DataDrivenAEC review — https://datadrivenaec.com/tools/sketchpro-ai
- SketchPro AECbytes review (Nov 2024) — https://www.aecbytes.com/review/2024/SketchProAI.html
- SketchPro LinkedIn launch (Jan 2026) — https://www.linkedin.com/posts/sketchpro-ai_after-more-than-a-year-of-building-alongside-activity-7455697543583207424-JmSx
- AEC Magazine — "The agentic future of BIM" — https://aecmag.com/bim/the-agentic-future-of-bim/
- ArchiLabs Revit MCP post — https://archilabs.ai/posts/revit-model-context-protocol
- ArchiLabs AI Copilot for Revit — https://archilabs.ai/posts/ai-copilot-for-revit
- Swapp Revit Co-Pilot — https://swapp.ai/revit-co-pilot-what-it-is-and-why-the-future-of-bim-needs-one/
- Scan-to-BIM state of the art 2026 — https://www.thefuture3d.com/blog/ai-point-cloud-to-bim/
- Andre Turati (SketchPro CEO) LinkedIn — https://www.linkedin.com/in/andreturati
- Julian Londono (SketchPro CTO) LinkedIn — https://www.linkedin.com/in/julian-londono/

---

## 13. Decision log

| Date | Decision | Reason |
|---|---|---|
| 2026-05-20 | Foreman > Datum/Plumb/AsBuilt for name | Anthropomorphizes the agent; foreman = on-site authority that coordinates the trades |
| 2026-05-20 | Bridge/full-stack scope (not pure-bullseye or adjacent-only) | Decker chose this knowing the Crystal Springs scope-trap risk. We compensate with aggressive fake/real split and v0-only commitment. |
| 2026-05-20 | Synthetic point cloud (not real public LIDAR data) | Full control, no licensing, no time on dataset hunt. Agent loop is the hero, not the data. |
| 2026-05-20 | v0 only (5 working days), v1 decided after application response | Lowest commitment, fastest signal, runway-aware |
| 2026-05-20 | Public repo from day 1 | Matches recommendation; fills SketchPro's public-engineering-content vacuum |
| 2026-05-20 | New Claude Code session in new repo (handoff doc pattern) | Matches AgentSpend pattern; cleaner separation of planning vs build context |

---

**Final reminder for the agent picking this up:** Decker is mentally tired, runway-pressured, and tends toward perfectionism. The job is to ship a working demo + draft writeup in 5 working days. If a decision is unclear, **default to the simpler, faster option.** The point of v0 is to get an artifact in his hand for the application — polish belongs in v1, which only happens if the application gets traction.

Ship the demo path. Skip the edge cases. Ship.
