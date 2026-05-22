import Link from "next/link";

export const metadata = {
  title: "Foreman — Writeup",
  description:
    "How Foreman is built: agent loop, diff primitive, firm KB, eval harness. Decision log and architecture.",
};

function ArchitectureDiagram() {
  // Inline SVG keeps the writeup a single file and screenshots cleanly.
  return (
    <svg
      viewBox="0 0 760 320"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Foreman architecture: user to chat to API to agent loop to tools and scene state, rendered through the Diff primitive."
      className="w-full max-w-full"
    >
      <style>{`
        .box { fill: #0f1722; stroke: #22d3ee; stroke-width: 1.2; }
        .box-alt { fill: #0f1722; stroke: #475569; stroke-width: 1; }
        .box-accent { fill: #082f3a; stroke: #22d3ee; stroke-width: 1.4; }
        .lbl { fill: #e2e8f0; font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; }
        .sub { fill: #94a3b8; font: 10px ui-monospace, SFMono-Regular, Menlo, monospace; }
        .edge { stroke: #475569; stroke-width: 1; fill: none; }
        .edge-accent { stroke: #22d3ee; stroke-width: 1.2; fill: none; }
        .arrow { fill: #475569; }
        .arrow-accent { fill: #22d3ee; }
      `}</style>
      <defs>
        <marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" className="arrow" />
        </marker>
        <marker id="ac" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" className="arrow-accent" />
        </marker>
      </defs>

      {/* User */}
      <rect x="20" y="130" width="100" height="50" rx="6" className="box-alt" />
      <text x="70" y="155" textAnchor="middle" className="lbl">user</text>
      <text x="70" y="170" textAnchor="middle" className="sub">(architect)</text>

      {/* Chat UI */}
      <rect x="160" y="130" width="120" height="50" rx="6" className="box" />
      <text x="220" y="155" textAnchor="middle" className="lbl">Chat.tsx</text>
      <text x="220" y="170" textAnchor="middle" className="sub">client + history</text>

      {/* API route */}
      <rect x="320" y="130" width="120" height="50" rx="6" className="box" />
      <text x="380" y="155" textAnchor="middle" className="lbl">/api/chat</text>
      <text x="380" y="170" textAnchor="middle" className="sub">route.ts</text>

      {/* Agent loop */}
      <rect x="480" y="110" width="140" height="90" rx="6" className="box-accent" />
      <text x="550" y="135" textAnchor="middle" className="lbl">runAgentLoop</text>
      <text x="550" y="152" textAnchor="middle" className="sub">claude-sonnet-4-6</text>
      <text x="550" y="168" textAnchor="middle" className="sub">≤ 6 tool rounds</text>
      <text x="550" y="184" textAnchor="middle" className="sub">stateless</text>

      {/* Tools */}
      <rect x="660" y="60" width="80" height="50" rx="6" className="box" />
      <text x="700" y="83" textAnchor="middle" className="lbl">tools.ts</text>
      <text x="700" y="98" textAnchor="middle" className="sub">3 tools</text>

      {/* Firm KB */}
      <rect x="660" y="135" width="80" height="50" rx="6" className="box" />
      <text x="700" y="158" textAnchor="middle" className="lbl">firm-kb</text>
      <text x="700" y="173" textAnchor="middle" className="sub">pacific-coast</text>

      {/* Scene state */}
      <rect x="660" y="210" width="80" height="50" rx="6" className="box" />
      <text x="700" y="233" textAnchor="middle" className="lbl">scene</text>
      <text x="700" y="248" textAnchor="middle" className="sub">snapshots[]</text>

      {/* Diff primitive */}
      <rect x="160" y="240" width="280" height="50" rx="6" className="box-accent" />
      <text x="300" y="262" textAnchor="middle" className="lbl">Diff.tsx — {`{before, after, summary, affected}`}</text>
      <text x="300" y="278" textAnchor="middle" className="sub">accept / reject · undo by slicing history</text>

      {/* Edges */}
      <path d="M120,155 L160,155" className="edge" markerEnd="url(#a)" />
      <path d="M280,155 L320,155" className="edge" markerEnd="url(#a)" />
      <path d="M440,155 L480,155" className="edge" markerEnd="url(#a)" />

      <path d="M620,140 L660,100" className="edge-accent" markerEnd="url(#ac)" />
      <path d="M620,155 L660,160" className="edge" markerEnd="url(#a)" />
      <path d="M620,180 L660,225" className="edge" markerEnd="url(#a)" />

      {/* Tool result -> Diff */}
      <path d="M550,200 L550,265 L440,265" className="edge-accent" markerEnd="url(#ac)" />

      {/* Diff -> Chat */}
      <path d="M220,240 L220,180" className="edge-accent" markerEnd="url(#ac)" />

      {/* legend */}
      <text x="20" y="305" className="sub">cyan = on the hot path · slate = adjacent state</text>
    </svg>
  );
}

type DecisionRow = {
  decision: string;
  alts: string;
  why: string;
  scale: string;
};

const DECISIONS: DecisionRow[] = [
  {
    decision: "Agent sees state descriptions, not raw geometry",
    alts: "Pass point arrays or mesh JSON into context",
    why: "A 300K-point cloud is ~1 MB per snapshot; the LLM is bad at reasoning over coordinates anyway.",
    scale: "Add a structured world-model the agent can query (counts, bounds, named regions) instead of free-text summaries.",
  },
  {
    decision: "Every tool returns {before, after, summary, affected}",
    alts: "Bespoke return shapes per tool",
    why: "One contract means one Diff component renders every action and the UI stays predictable.",
    scale: "Promote the shape to a typed envelope with provenance + cost metadata for observability.",
  },
  {
    decision: "Firm KB is JSON data, not prompt text",
    alts: "Bake firm conventions into the system prompt",
    why: "Adding a firm should be a config commit, not a prompt edit; tools can read the same KB the prompt references.",
    scale: "Move to a versioned KB store with diff review; let firms edit standards in a UI that round-trips to the same schema.",
  },
  {
    decision: "Architect-in-the-loop is the runtime eval; harness is the CI eval",
    alts: "Pick one — automated scoring OR human review",
    why: "They answer different questions: 'is this drawing acceptable today' vs. 'did the agent regress this week'.",
    scale: "Stream accept/reject telemetry back into the eval corpus so the CI grader learns from every real session.",
  },
  {
    decision: "Plan mode over autonomous execution",
    alts: "Let the agent execute a multi-step plan unattended",
    why: "Architects trust diffs they previewed; the cost of being wrong here is a re-do, not a re-build.",
    scale: "Tiered autonomy: cheap reversible actions auto-run, schema-changing actions stay gated, with per-firm policy.",
  },
  {
    decision: "Teach mode is a system-prompt mode, not a fork",
    alts: "Separate codebase or feature flag tree per audience",
    why: "One team, two UX modes, shared invariants — the tool surface and Diff contract don't change.",
    scale: "Generalize to N modes (review, plan, teach, audit) selected by a single mode router with shared eval coverage.",
  },
  {
    decision: "Tool outputs are canned by design",
    alts: "Stand up real point-cloud ML for the demo",
    why: "The agent loop is the hero of this artifact; real geometry is a 6-month team effort and not what the role is about.",
    scale: "Swap canned outputs for real services behind the same tool interface — the agent and UI don't need to change.",
  },
  {
    decision: "SVG (not canvas) for the sheet",
    alts: "Canvas, WebGL, or PDF",
    why: "Inspectable in DevTools, screenshots cleanly, embeds in this writeup, diffs as text.",
    scale: "Keep SVG as the source of truth; emit PDF/DWG/IFC from it server-side when a firm needs print artifacts.",
  },
  {
    decision: "claude-sonnet-4-6 over Opus",
    alts: "Opus for stronger reasoning, Haiku for cost",
    why: "Tool use is excellent at Sonnet and the latency budget for a live demo is tight.",
    scale: "Route by step: Sonnet for tool-calling, Opus for plan synthesis, Haiku for narration. Cache the system prompt + KB.",
  },
  {
    decision: "State is an append-only snapshot history",
    alts: "Compute reverse-diffs and patch in place",
    why: "Undo is slicing the array; no diff-of-diff logic, no merge conflicts between proposed and accepted state.",
    scale: "Persist snapshots to a content-addressed store so sessions are shareable, replayable, and auditable.",
  },
];

function DecisionLog() {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950/60">
      <table className="w-full border-collapse text-left text-[13px] leading-6">
        <thead className="bg-zinc-900/70 text-[11px] uppercase tracking-wider text-zinc-400">
          <tr>
            <th className="border-b border-zinc-800 px-4 py-3 align-top font-medium">Decision</th>
            <th className="border-b border-zinc-800 px-4 py-3 align-top font-medium">Alternatives</th>
            <th className="border-b border-zinc-800 px-4 py-3 align-top font-medium">Why</th>
            <th className="border-b border-zinc-800 px-4 py-3 align-top font-medium">
              At 10× scale
            </th>
          </tr>
        </thead>
        <tbody className="text-zinc-300">
          {DECISIONS.map((d, i) => (
            <tr key={i} className="align-top">
              <td className="border-t border-zinc-800/70 px-4 py-3 font-medium text-zinc-100">
                {d.decision}
              </td>
              <td className="border-t border-zinc-800/70 px-4 py-3 text-zinc-400">
                {d.alts}
              </td>
              <td className="border-t border-zinc-800/70 px-4 py-3">{d.why}</td>
              <td className="border-t border-zinc-800/70 px-4 py-3 text-zinc-400">
                {d.scale}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mt-12 scroll-mt-24">
      <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-cyan-400">
        {title}
      </h2>
      <div className="mt-3 space-y-4 text-[15px] leading-7 text-zinc-300">
        {children}
      </div>
    </section>
  );
}

export default function WriteupPage() {
  return (
    <main className="min-h-dvh bg-[#070a10] px-6 py-16 text-zinc-100">
      <article className="mx-auto max-w-3xl">
        <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">
          <Link href="/" className="hover:text-zinc-300">
            Foreman
          </Link>
          <span className="px-2 text-zinc-700">/</span>
          <span className="text-zinc-400">writeup</span>
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          How Foreman is built
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Agent loop, diff primitive, firm KB, eval harness — and the
          decisions behind them.
        </p>

        <Section id="tldr" title="TL;DR">
          <p>
            Foreman is a Cursor-style agent that walks an architect from a
            synthetic drone LIDAR scan to a dimensioned, firm-standards-conformant
            as-built. It was built as a 5-day artifact for the SketchPro MTS role
            — a working demo plus this writeup, not a product.
          </p>
          <div className="mt-6 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
            <ArchitectureDiagram />
          </div>
        </Section>

        <Section id="why" title="Why this shape">
          <p>
            SketchPro&rsquo;s wedge is Cursor-for-architects: a chat that
            produces real documentation from a real model, every action
            previewed, reviewable, reversible, and gated against a per-firm
            standards KB. That UX is the company&rsquo;s thesis, not a UI choice.
            Foreman is built to demonstrate that I can design and ship inside
            that shape.
          </p>
          <p>
            But Foreman deliberately picks the <em>upstream</em> slice that
            SketchPro doesn&rsquo;t yet own — scan-to-model — rather than
            duplicating their Revit add-in. The agent loop, Diff primitive,
            firm KB, plan/teach modes, and eval harness are the same patterns
            their product needs; the domain is the one I lived at Crossflight
            doing drone LIDAR survey work. The framing is &ldquo;the workflow
            upstream of SketchPro Copilot,&rdquo; not &ldquo;a second Copilot.&rdquo;
          </p>
          <p>
            Honesty bar: the geometry is canned. The agent loop, tool contract,
            Diff primitive, firm KB, eval harness, and plan/teach modes are
            real code. The point cloud, wall extraction, and dimension
            placement are pre-computed snapshots wired behind tools that look
            real to the model. Real scan-to-BIM ML is a six-month team
            project; what&rsquo;s being evaluated here is agent design, not
            point-cloud segmentation.
          </p>
        </Section>

        <Section id="architecture" title="Architecture">
          <p>
            The hot path is short. The browser owns the conversation and the
            scene history. Each user message posts the full transcript plus the
            current snapshot description to <code>/api/chat</code>, which runs a
            multi-turn loop against <code>claude-sonnet-4-6</code> with three
            tools registered: <code>filter_ground</code>,{" "}
            <code>extract_footprint_and_fit_walls</code>, and{" "}
            <code>place_dimensions</code>. The loop runs at most six rounds and
            is stateless about the scene — the client is the source of truth.
          </p>
          <p>
            Every tool returns <code>{`{before, after, summary, affected}`}</code>.
            The Diff component renders that shape inline in chat with
            accept/reject controls; accepting appends a snapshot, undo slices
            the history. The agent never sees raw geometry — only the current
            snapshot&rsquo;s description — which is the single most important
            context-design decision in the project.
          </p>
        </Section>

        <Section id="decisions" title="Decision log">
          <p className="text-zinc-400">
            Ten decisions that shaped the codebase, with what I&rsquo;d revisit
            if this were a real product at ten times the scope.
          </p>
          <DecisionLog />
        </Section>

        <Section id="eval" title="Eval harness">
          {/* ASSUMES: Item A (eval harness at /eval) has merged with the 5 cases and 3 scorer types described in the spec. */}
          <p>
            The harness at <code>/eval</code> ships with five starter cases —
            cleanup, exterior dimensioning, titleblock conformance, error
            recovery, and undo correctness — scored three ways: structural
            checks against the final snapshot, an LLM judge over the
            transcript, and trace scorers that inspect which tools were called
            in which order. Five cases is a starting corpus, not a finished
            one; the path to two hundred is straightforward data work and the
            gate on every deploy.
          </p>
        </Section>

        <Section id="not-in-demo" title="What is not in the demo">
          <ul className="list-disc space-y-2 pl-5 marker:text-zinc-600">
            <li>
              Real point-cloud ML. Out of scope on purpose — the agent loop is
              what&rsquo;s being evaluated, and faking the geometry behind a
              real tool interface costs nothing if the interface is right.
            </li>
            <li>
              A Revit .NET add-in. That&rsquo;s SketchPro&rsquo;s actual
              product. The API boundary is acknowledged; the rest is theirs.
            </li>
            <li>
              A multi-firm KB. One firm (Pacific Coast Architects) proves the
              schema; N firms is a data exercise behind the same JSON contract.
            </li>
          </ul>
        </Section>

        <Section id="competitive" title="Competitive context">
          <p>
            Swapp, ArchiLabs, Glyph (Chaos/EvolveLab), Augmenta, and Hypar
            each own a slice of the AEC-AI stack — schematic planning, Revit
            copilots, parametric generation, structural design. Foreman picks
            the upstream slice none of them own end-to-end: scan to documented
            as-built, with the same UX disciplines (preview, diff, firm-gated)
            that the Revit-side tools have settled on.
          </p>
        </Section>

        <Section id="closing" title="Closing note">
          <p>
            Built in roughly twenty-five productive hours across six days.
            There are decisions I&rsquo;d revisit, code I&rsquo;d rewrite, and
            models I&rsquo;d swap — happy to walk through any of it.
          </p>
          <p className="text-sm text-zinc-500">
            <Link href="/demo" className="text-cyan-400 hover:text-cyan-300">
              Try the demo →
            </Link>
          </p>
        </Section>
      </article>
    </main>
  );
}
