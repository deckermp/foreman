"use client";

import type { SceneSnapshot } from "./types";

type Wall = {
  id: string;
  a: [number, number];
  b: [number, number];
  length_mm: number;
};

function extractWalls(snapshot: SceneSnapshot): Wall[] {
  const data = snapshot.data as { walls?: Wall[] } | undefined;
  return data?.walls ?? [];
}

/**
 * 2D top-down plan view. World units are meters with origin at the building
 * centroid; we set up a viewBox in meters and let SVG handle the projection.
 * North is up. Subtle measurement grid behind the walls.
 */
export function PlanView({ snapshot }: { snapshot: SceneSnapshot }) {
  const walls = extractWalls(snapshot);

  // Padding around the walls so the view doesn't crop tight.
  const VIEW_HALF = 14; // meters
  const viewBox = `${-VIEW_HALF} ${-VIEW_HALF} ${VIEW_HALF * 2} ${VIEW_HALF * 2}`;

  return (
    <div className="relative h-full w-full bg-[#070a10]">
      <svg
        viewBox={viewBox}
        className="h-full w-full"
        preserveAspectRatio="xMidYMid meet"
        style={{ transform: "scaleY(-1)" }} // SVG y-down → world y-up
      >
        <defs>
          <pattern
            id="grid-1m"
            x="0"
            y="0"
            width="1"
            height="1"
            patternUnits="userSpaceOnUse"
          >
            <path d="M1 0 L0 0 0 1" fill="none" stroke="#1c2530" strokeWidth="0.02" />
          </pattern>
          <pattern
            id="grid-5m"
            x="0"
            y="0"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <path d="M5 0 L0 0 0 5" fill="none" stroke="#243246" strokeWidth="0.04" />
          </pattern>
        </defs>

        {/* Grids */}
        <rect
          x={-VIEW_HALF}
          y={-VIEW_HALF}
          width={VIEW_HALF * 2}
          height={VIEW_HALF * 2}
          fill="url(#grid-1m)"
        />
        <rect
          x={-VIEW_HALF}
          y={-VIEW_HALF}
          width={VIEW_HALF * 2}
          height={VIEW_HALF * 2}
          fill="url(#grid-5m)"
        />

        {/* Origin crosshair */}
        <line x1={-0.4} y1={0} x2={0.4} y2={0} stroke="#33CFF4" strokeWidth="0.04" />
        <line x1={0} y1={-0.4} x2={0} y2={0.4} stroke="#33CFF4" strokeWidth="0.04" />

        {/* Building footprint outline (filled) */}
        {walls.length > 0 && (
          <polygon
            points={walls.map((w) => `${w.a[0]},${w.a[1]}`).join(" ")}
            fill="rgba(51,207,244,0.06)"
            stroke="none"
          />
        )}

        {/* Walls */}
        {walls.map((w) => (
          <g key={w.id}>
            <line
              x1={w.a[0]}
              y1={w.a[1]}
              x2={w.b[0]}
              y2={w.b[1]}
              stroke="#33CFF4"
              strokeWidth="0.12"
              strokeLinecap="square"
            />
            {/* Wall endpoint markers */}
            <circle cx={w.a[0]} cy={w.a[1]} r="0.15" fill="#33CFF4" />
            <circle cx={w.b[0]} cy={w.b[1]} r="0.15" fill="#33CFF4" />
          </g>
        ))}
      </svg>

      {/* HUD overlays — sit outside the SVG so they aren't y-flipped */}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1 font-mono text-[10px] text-slate-400">
        <span className="rounded bg-slate-900/80 px-1.5 py-0.5 text-slate-200 backdrop-blur">
          PLAN · TOP-DOWN
        </span>
        <span className="rounded bg-slate-900/80 px-1.5 py-0.5 text-slate-500 backdrop-blur">
          {walls.length} walls · orthogonal · PCA fit
        </span>
      </div>
      <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
        <span className="rounded bg-slate-900/80 px-1.5 py-0.5 text-slate-200 backdrop-blur">
          N ↑
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 font-mono text-[10px] text-slate-500">
        <span className="rounded bg-slate-900/80 px-1.5 py-0.5 backdrop-blur">
          1 grid unit = 1 m
        </span>
      </div>
    </div>
  );
}
