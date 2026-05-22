import Link from "next/link";
import {
  ArrowRight,
  GitCompareArrows,
  Ruler,
  Settings2,
} from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex flex-1 flex-col">
        {/* Hero */}
        <section className="border-b border-slate-200">
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:gap-16 lg:py-28">
            <div className="flex max-w-2xl flex-col">
              <div className="mb-8 inline-flex items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-2.5 py-1">
                <span className="h-2 w-2 rounded-full bg-brand-cyan" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-600">
                  Prototype Build 0.1.0
                </span>
              </div>
              <h1 className="mb-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
                The AI foreman for documented as-builts
              </h1>
              <p className="mb-10 max-w-xl text-base leading-relaxed text-slate-600 md:text-lg">
                A Cursor-style agent that walks a synthetic drone LIDAR scan into a
                reviewed, reversible, firm-standards-aware site plan.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/demo"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 text-sm font-medium text-slate-50 transition-colors hover:bg-slate-800"
                >
                  Try the demo
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/writeup"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-6 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
                >
                  Read the writeup
                </Link>
              </div>
            </div>

            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg border border-slate-800 bg-[#020617] p-4 lg:aspect-auto lg:h-[560px]">
              <div className="absolute inset-0 bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:16px_16px] opacity-50" />
              <svg
                className="h-full w-full text-brand-cyan opacity-80"
                viewBox="0 0 400 400"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M50 300L200 220L350 300L200 380L50 300Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="bevel"
                />
                <path
                  d="M50 300V150L200 70L350 150V300"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="bevel"
                />
                <path d="M200 220V70" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M125 110V260"
                  stroke="#334155"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <path
                  d="M275 110V260"
                  stroke="#334155"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <circle
                  cx="200"
                  cy="220"
                  r="4"
                  fill="#020617"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="50" cy="300" r="3" fill="currentColor" />
                <circle cx="350" cy="300" r="3" fill="currentColor" />
                <circle
                  cx="200"
                  cy="70"
                  r="4"
                  fill="#020617"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
              <div className="absolute left-4 top-4 flex flex-col gap-1">
                <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                  Projection
                </span>
                <span className="font-mono text-xs text-brand-cyan">
                  ISOMETRIC WIREFRAME
                </span>
              </div>
              <div className="absolute bottom-4 right-4 flex gap-4 font-mono text-[10px] uppercase text-slate-500">
                <span>DIM 400×400</span>
                <span>AXIS Z-UP</span>
              </div>
            </div>
          </div>
        </section>

        {/* Proof points */}
        <section className="border-b border-slate-200">
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 px-6 py-20 md:grid-cols-3">
            <ProofCard
              icon={<Settings2 className="h-5 w-5 text-slate-700" />}
              title="Architect-in-the-loop"
              body="Foreman does the tedious extraction. You stay in command of spatial reasoning and structural intent."
            />
            <ProofCard
              icon={<Ruler className="h-5 w-5 text-slate-700" />}
              title="Firm-standards-aware"
              body="Output conforms to your firm KB: naming conventions, dimension styles, layer logic, sheet templates."
            />
            <ProofCard
              icon={<GitCompareArrows className="h-5 w-5 text-slate-700" />}
              title="Diff-first tool calls"
              body="Every operation produces a previewable, reviewable, reversible diff. Nothing mutates state without your accept."
            />
          </div>
        </section>

        {/* Product visual */}
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto w-full max-w-[1440px] px-6 py-24">
            <div className="flex h-[600px] w-full flex-col overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-4">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-slate-300" />
                  <span className="h-3 w-3 rounded-full bg-slate-300" />
                  <span className="h-3 w-3 rounded-full bg-slate-300" />
                </div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                  Foreman Workspace
                </span>
                <span className="w-10" />
              </div>
              <div className="flex flex-1 overflow-hidden">
                <div className="flex w-[280px] shrink-0 flex-col border-r border-slate-200 bg-white p-4">
                  <span className="mb-3 font-mono text-[10px] uppercase tracking-widest text-slate-500">
                    Files
                  </span>
                  <ul className="space-y-1 font-mono text-xs text-slate-600">
                    <li>scans/drone_2026_05_20.las</li>
                    <li className="text-slate-400">scans/control_points.csv</li>
                    <li className="rounded bg-brand-cyan/10 px-2 py-1 text-brand-cyan">
                      derived/cleaned_scan.foreman
                    </li>
                    <li className="text-slate-400">derived/A100_site_plan.svg</li>
                    <li className="text-slate-400">firm/pacific-coast-kb.json</li>
                  </ul>
                </div>

                <div className="relative flex flex-1 items-center justify-center overflow-hidden border-r border-slate-200 bg-[#020617]">
                  <div className="absolute inset-0 bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:16px_16px] opacity-50" />
                  <div className="relative z-10 flex aspect-video w-[70%] flex-col border-[1.5px] border-slate-200 bg-slate-900 p-4">
                    <div className="font-mono text-[10px] uppercase text-slate-500">
                      A100 · overall site plan
                    </div>
                    <div className="mt-2 flex-1 border border-slate-700">
                      <div className="h-full w-full" style={{
                        backgroundImage: "linear-gradient(to right, rgba(51,207,244,0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(51,207,244,0.15) 1px, transparent 1px)",
                        backgroundSize: "32px 32px",
                      }} />
                    </div>
                  </div>
                  <div className="absolute bottom-3 left-3 font-mono text-[10px] text-slate-500">
                    MODE · SHEET · 1:100
                  </div>
                </div>

                <div className="flex w-[320px] shrink-0 flex-col bg-white">
                  <div className="border-b border-slate-200 p-3 font-mono text-[10px] uppercase tracking-widest text-slate-500">
                    Agent
                  </div>
                  <div className="flex-1 space-y-3 p-3 text-xs">
                    <div className="rounded border border-slate-200 bg-slate-50 p-2 font-mono">
                      <div className="text-brand-cyan">✓ filter_ground</div>
                      <div className="mt-1 text-slate-500">Dropped 217,000 returns.</div>
                    </div>
                    <div className="rounded border border-slate-200 bg-slate-50 p-2 font-mono">
                      <div className="text-brand-cyan">✓ extract_footprint</div>
                      <div className="mt-1 text-slate-500">4 walls, 15.0×10.0m.</div>
                    </div>
                    <div className="rounded border border-slate-200 bg-slate-50 p-2 font-mono">
                      <div className="text-brand-cyan">✓ generate_sheet</div>
                      <div className="mt-1 text-slate-500">A100 dimensioned, PCA style.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-b border-slate-200">
          <div className="mx-auto w-full max-w-[1440px] px-6 py-24">
            <h2 className="mb-12 font-display text-2xl font-medium md:text-3xl">
              How it works
            </h2>
            <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 md:grid-cols-3">
              <Step
                num="01"
                title="Scan ingest"
                body="Raw LIDAR point clouds are loaded, denoised, and aligned to your survey control."
              />
              <Step
                num="02"
                title="Model build"
                body="Vector primitives are fitted to point clusters. Walls, openings, and corners snap to firm tolerance."
              />
              <Step
                num="03"
                title="Documentation"
                body="Geometry is composed onto a firm-templated sheet with dimensions, north arrow, and titleblock."
              />
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="border-b border-slate-200">
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 py-24 text-center">
            <p className="mb-8 max-w-xl font-mono text-sm leading-relaxed text-slate-500 md:text-base">
              Built as an application artifact for the Member of Technical Staff role
              at SketchPro.ai.
            </p>
            <Link
              href="/demo"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-8 text-sm font-medium text-slate-50 transition-colors hover:bg-slate-800"
            >
              Open the demo
            </Link>
          </div>
        </section>
      </main>

      <footer className="mt-auto w-full border-t border-slate-200 px-6 py-8">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-4 font-mono text-xs text-slate-500 sm:flex-row">
          <div>Decker Paulmeier · 2026</div>
          <div className="flex gap-4 uppercase tracking-wider">
            <a
              href="https://github.com/deckermp/foreman"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-slate-900"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/deckerpaulmeier/"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-slate-900"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Navbar() {
  return (
    <nav className="sticky top-0 z-50 flex h-16 items-center border-b border-slate-200 bg-white/80 px-6 backdrop-blur">
      <Link href="/" className="flex items-center gap-2">
        <div className="h-4 w-4 rounded-sm bg-logo-gradient" />
        <span className="font-display text-lg font-semibold tracking-tight text-slate-900">
          Foreman
        </span>
      </Link>
      <div className="ml-auto flex items-center gap-6 font-mono text-xs font-medium uppercase tracking-wider">
        <Link href="/demo" className="text-slate-500 transition-colors hover:text-slate-900">
          Demo
        </Link>
        <Link href="/eval" className="text-slate-500 transition-colors hover:text-slate-900">
          Eval
        </Link>
        <Link href="/writeup" className="text-slate-500 transition-colors hover:text-slate-900">
          Writeup
        </Link>
        <a
          href="https://github.com/deckermp/foreman"
          target="_blank"
          rel="noreferrer"
          className="text-slate-500 transition-colors hover:text-slate-900"
        >
          GitHub
        </a>
      </div>
    </nav>
  );
}

function ProofCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6">
      {icon}
      <h3 className="font-display text-base font-medium text-slate-900">{title}</h3>
      <p className="mt-auto text-sm leading-relaxed text-slate-600">{body}</p>
    </div>
  );
}

function Step({ num, title, body }: { num: string; title: string; body: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="mb-2 font-mono text-[10px] uppercase tracking-widest text-slate-500">
        {num}
      </span>
      <h4 className="font-mono text-sm font-semibold uppercase tracking-wide text-slate-900">
        {title}
      </h4>
      <p className="text-sm text-slate-600">{body}</p>
    </div>
  );
}
