import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#070a10] px-6 text-zinc-100">
      <div className="max-w-xl">
        <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">
          Foreman
        </div>
        <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          The AI foreman that walks your scan into a documented as-built.
        </h1>
        <p className="mt-4 text-sm leading-6 text-zinc-400">
          A Cursor-style agent that takes a drone LIDAR scan and produces a
          dimensioned site plan, gated on firm standards. Every action is
          previewed, reviewable, and reversible.
        </p>
        <div className="mt-8 flex items-center gap-3">
          <Link
            href="/demo"
            className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white"
          >
            Try the demo
          </Link>
          <span className="text-xs text-zinc-600">
            Writeup coming Day 4 · application artifact for SketchPro.ai
          </span>
        </div>
      </div>
    </main>
  );
}
