"use client";

import type { SceneSnapshot } from "./types";
import { loadPacificCoastKB } from "@/lib/firm-kb/schema";

type Wall = {
  id: string;
  a: [number, number];
  b: [number, number];
  length_mm: number;
};

type DimEntry = {
  id: string;
  offset_mm: number;
  style: string;
  chain?: boolean;
};

function extractData(snapshot: SceneSnapshot): {
  walls: Wall[];
  dims: DimEntry[];
} {
  const data = snapshot.data as
    | { walls?: Wall[]; dimensions?: DimEntry[] }
    | undefined;
  return { walls: data?.walls ?? [], dims: data?.dimensions ?? [] };
}

/**
 * SVG sheet view. Coordinate system: paper millimeters (ARCH-D = 914×610mm).
 * Building geometry is in world meters; converted to paper space at 1:100.
 *
 * Layout: titleblock right strip (130mm), plan in the main area, dimension
 * chains offset per the firm KB (1500mm at world scale).
 */
export function SheetView({ snapshot }: { snapshot: SceneSnapshot }) {
  const { walls, dims } = extractData(snapshot);
  const kb = loadPacificCoastKB();

  // ARCH-D paper, in mm
  const PAPER_W = 914;
  const PAPER_H = 610;
  const TB_W = 130; // titleblock strip width
  const MARGIN = 20;

  // Plan area
  const PLAN_X0 = MARGIN;
  const PLAN_Y0 = MARGIN;
  const PLAN_W = PAPER_W - TB_W - MARGIN * 2;
  const PLAN_H = PAPER_H - MARGIN * 2;
  const PLAN_CX = PLAN_X0 + PLAN_W / 2;
  const PLAN_CY = PLAN_Y0 + PLAN_H / 2;

  // World → paper: at 1:100, 1m = 10mm on paper.
  const SCALE = 10;

  // Project a world (m) point to paper (mm). Note paper-y is down, world-y is up.
  function project(p: [number, number]): [number, number] {
    return [PLAN_CX + p[0] * SCALE, PLAN_CY - p[1] * SCALE];
  }

  // Compute outward normal for a wall (pointing away from origin)
  function outwardNormal(w: Wall): [number, number] {
    const mid: [number, number] = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    const len = Math.hypot(mid[0], mid[1]) || 1;
    return [mid[0] / len, mid[1] / len];
  }

  // Convert a dim entry to a paper-space chain: walks the outside of the wall,
  // offset by `offset_mm` (in world mm) along its outward normal.
  function dimChain(w: Wall, offset_mm: number) {
    const n = outwardNormal(w);
    const offset_m = offset_mm / 1000;
    const a: [number, number] = [w.a[0] + n[0] * offset_m, w.a[1] + n[1] * offset_m];
    const b: [number, number] = [w.b[0] + n[0] * offset_m, w.b[1] + n[1] * offset_m];
    return {
      a: project(a),
      b: project(b),
      midText: project([
        (a[0] + b[0]) / 2 + n[0] * 0.4,
        (a[1] + b[1]) / 2 + n[1] * 0.4,
      ]),
      label: `${Math.round(w.length_mm)}`,
      // For tick orientation
      n,
    };
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#1a1f2a] p-6">
      <div className="relative aspect-[914/610] h-full max-h-[88%] w-auto rounded-sm bg-[#f7f6f1] shadow-2xl shadow-black/70">
        <svg
          viewBox={`0 0 ${PAPER_W} ${PAPER_H}`}
          className="h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Sheet border */}
          <rect
            x={5}
            y={5}
            width={PAPER_W - 10}
            height={PAPER_H - 10}
            fill="none"
            stroke="#1f2937"
            strokeWidth="0.6"
          />
          <rect
            x={12}
            y={12}
            width={PAPER_W - 24}
            height={PAPER_H - 24}
            fill="none"
            stroke="#1f2937"
            strokeWidth="0.3"
          />

          {/* === Plan area === */}
          {/* Light building floor fill */}
          {walls.length > 0 && (
            <polygon
              points={walls.map((w) => project(w.a).join(",")).join(" ")}
              fill="#dbe2e9"
              stroke="none"
            />
          )}

          {/* Walls */}
          {walls.map((w) => {
            const a = project(w.a);
            const b = project(w.b);
            return (
              <line
                key={w.id}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke="#1f2937"
                strokeWidth="0.9"
                strokeLinecap="square"
              />
            );
          })}

          {/* Dimension chains (PCA: 1500mm offset, tick style) */}
          {dims.length > 0 &&
            walls.map((w, i) => {
              const dim = dims[i];
              if (!dim) return null;
              const c = dimChain(w, dim.offset_mm);
              const tickLen = 1.6; // mm on paper
              // Tick perpendicular to the dim line, drawn along the wall direction
              const dx = c.b[0] - c.a[0];
              const dy = c.b[1] - c.a[1];
              const len = Math.hypot(dx, dy) || 1;
              const tx = (dx / len) * tickLen;
              const ty = (dy / len) * tickLen;
              // Tick perpendicular
              const px = -ty;
              const py = tx;
              return (
                <g key={dim.id} stroke="#0e7490" strokeWidth="0.35" fill="#0e7490">
                  {/* dim line */}
                  <line x1={c.a[0]} y1={c.a[1]} x2={c.b[0]} y2={c.b[1]} />
                  {/* extension lines from wall ends to dim line */}
                  <line
                    x1={project(w.a)[0]}
                    y1={project(w.a)[1]}
                    x2={c.a[0]}
                    y2={c.a[1]}
                    strokeDasharray="0.6 0.6"
                  />
                  <line
                    x1={project(w.b)[0]}
                    y1={project(w.b)[1]}
                    x2={c.b[0]}
                    y2={c.b[1]}
                    strokeDasharray="0.6 0.6"
                  />
                  {/* ticks at each endpoint (45° style) */}
                  <line
                    x1={c.a[0] - px / 2}
                    y1={c.a[1] - py / 2}
                    x2={c.a[0] + px / 2}
                    y2={c.a[1] + py / 2}
                  />
                  <line
                    x1={c.b[0] - px / 2}
                    y1={c.b[1] - py / 2}
                    x2={c.b[0] + px / 2}
                    y2={c.b[1] + py / 2}
                  />
                  {/* label */}
                  <text
                    x={c.midText[0]}
                    y={c.midText[1]}
                    fontSize="4"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    textAnchor="middle"
                    stroke="none"
                  >
                    {c.label}
                  </text>
                </g>
              );
            })}

          {/* North arrow */}
          <g transform={`translate(${PLAN_X0 + 18}, ${PLAN_Y0 + 18})`}>
            <circle r="8" fill="none" stroke="#1f2937" strokeWidth="0.4" />
            <path d="M 0 -7 L 3 5 L 0 2 L -3 5 Z" fill="#1f2937" />
            <text
              y="-9.5"
              fontSize="4"
              fontFamily="ui-monospace, monospace"
              textAnchor="middle"
              fill="#1f2937"
            >
              N
            </text>
          </g>

          {/* Scale bar */}
          <g transform={`translate(${PLAN_X0 + 18}, ${PLAN_Y0 + PLAN_H - 18})`}>
            <rect x={0} y={0} width={50} height={3} fill="none" stroke="#1f2937" strokeWidth="0.3" />
            <rect x={0} y={0} width={10} height={3} fill="#1f2937" />
            <rect x={20} y={0} width={10} height={3} fill="#1f2937" />
            <rect x={40} y={0} width={10} height={3} fill="#1f2937" />
            <text x={0} y={8} fontSize="3" fontFamily="ui-monospace, monospace" fill="#1f2937">
              0
            </text>
            <text x={25} y={8} fontSize="3" fontFamily="ui-monospace, monospace" textAnchor="middle" fill="#1f2937">
              SCALE 1:100
            </text>
            <text x={50} y={8} fontSize="3" fontFamily="ui-monospace, monospace" textAnchor="end" fill="#1f2937">
              5m
            </text>
          </g>

          {/* === Titleblock (right strip) === */}
          <g transform={`translate(${PAPER_W - TB_W - MARGIN}, ${MARGIN})`}>
            <rect
              x={0}
              y={0}
              width={TB_W}
              height={PAPER_H - MARGIN * 2}
              fill="#ffffff"
              stroke="#1f2937"
              strokeWidth="0.4"
            />

            {/* Firm logo block */}
            <rect x={0} y={0} width={TB_W} height={30} fill="#0f172a" />
            <text
              x={TB_W / 2}
              y={14}
              fontSize="8"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              fontWeight="700"
              textAnchor="middle"
              fill="#ffffff"
              letterSpacing="2"
            >
              {kb.naming_conventions.sheet_prefix}
            </text>
            <text
              x={TB_W / 2}
              y={22}
              fontSize="3.2"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              textAnchor="middle"
              fill="#94a3b8"
              letterSpacing="1.5"
            >
              {kb.firm_name.toUpperCase()}
            </text>

            {/* Project field */}
            <g transform="translate(6, 40)">
              <text fontSize="2.8" fill="#64748b" fontFamily="ui-monospace, monospace" letterSpacing="0.5">
                PROJECT
              </text>
              <text y={6} fontSize="5" fill="#0f172a" fontFamily="ui-sans-serif, system-ui, sans-serif" fontWeight="600">
                Site Survey 2026-05-20
              </text>
              <text y={11} fontSize="3" fill="#475569" fontFamily="ui-sans-serif, system-ui, sans-serif">
                Synthetic LIDAR scan
              </text>
              <line x1={0} y1={15} x2={TB_W - 12} y2={15} stroke="#cbd5e1" strokeWidth="0.3" />
            </g>

            {/* Sheet field */}
            <g transform="translate(6, 65)">
              <text fontSize="2.8" fill="#64748b" fontFamily="ui-monospace, monospace" letterSpacing="0.5">
                SHEET
              </text>
              <text y={8} fontSize="9" fill="#0f172a" fontFamily="ui-monospace, monospace" fontWeight="700">
                A100
              </text>
              <text y={14} fontSize="3.2" fill="#475569" fontFamily="ui-sans-serif, system-ui, sans-serif">
                Overall Site Plan
              </text>
              <line x1={0} y1={18} x2={TB_W - 12} y2={18} stroke="#cbd5e1" strokeWidth="0.3" />
            </g>

            {/* Scale / date */}
            <g transform="translate(6, 92)">
              <text fontSize="2.6" fill="#64748b" fontFamily="ui-monospace, monospace">SCALE</text>
              <text x={26} fontSize="2.6" fill="#0f172a" fontFamily="ui-monospace, monospace">1 : 100</text>

              <text y={5} fontSize="2.6" fill="#64748b" fontFamily="ui-monospace, monospace">SIZE</text>
              <text x={26} y={5} fontSize="2.6" fill="#0f172a" fontFamily="ui-monospace, monospace">{kb.sheet_template.size}</text>

              <text y={10} fontSize="2.6" fill="#64748b" fontFamily="ui-monospace, monospace">DATE</text>
              <text x={26} y={10} fontSize="2.6" fill="#0f172a" fontFamily="ui-monospace, monospace">2026-05-22</text>

              <text y={15} fontSize="2.6" fill="#64748b" fontFamily="ui-monospace, monospace">REV</text>
              <text x={26} y={15} fontSize="2.6" fill="#0f172a" fontFamily="ui-monospace, monospace">— · DRAFT</text>
              <line x1={0} y1={19} x2={TB_W - 12} y2={19} stroke="#cbd5e1" strokeWidth="0.3" />
            </g>

            {/* Firm address footer */}
            <g transform={`translate(6, ${PAPER_H - MARGIN * 2 - 22})`}>
              <text fontSize="2.6" fill="#64748b" fontFamily="ui-monospace, monospace">FIRM</text>
              <text y={5} fontSize="3" fill="#0f172a" fontFamily="ui-sans-serif, system-ui, sans-serif" fontWeight="600">
                {kb.firm_name}
              </text>
              <text y={10} fontSize="2.6" fill="#475569" fontFamily="ui-sans-serif, system-ui, sans-serif">
                {kb.sheet_template.titleblock.firm_address}
              </text>
              <text y={17} fontSize="2.4" fill="#94a3b8" fontFamily="ui-monospace, monospace">
                Generated by Foreman · KB v3
              </text>
            </g>
          </g>
        </svg>

        {/* HUD overlay — paper feel */}
        <div className="pointer-events-none absolute -top-7 left-0 font-mono text-[10px] uppercase tracking-wider text-slate-500">
          {kb.sheet_template.size} · 1:100 · {kb.firm_name}
        </div>
      </div>
    </div>
  );
}
