import type Anthropic from "@anthropic-ai/sdk";
import type { SceneMode, SceneSnapshot } from "@/lib/scene/types";
import type { Plan, PlanStep } from "./plan-types";

export type ToolDiff = {
  before: { id: string; description: string; pointCount?: number; mode: SceneMode };
  after: { id: string; description: string; pointCount?: number; mode: SceneMode; data?: unknown };
  summary: string;
  affected: { id: string; kind: string; detail: string }[];
};

export type ToolResult =
  | { ok: true; diff: ToolDiff }
  | { ok: true; plan: Plan }
  | { ok: false; error: string };

export type ToolContext = {
  currentSnapshot: SceneSnapshot;
};

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "filter_ground",
    description:
      "Drops ground, vegetation, and noise returns from the current raw point cloud. Use early, after scan ingest. Input snapshot mode must be '3d_points' with a high point count (raw scan).",
    input_schema: {
      type: "object",
      properties: {
        keep_above_m: {
          type: "number",
          description:
            "Returns below this elevation (meters) are dropped. Default 0.3.",
        },
      },
    },
  },
  {
    name: "extract_footprint_and_fit_walls",
    description:
      "Fits an orthogonal building footprint to the cleaned point cloud and snaps 4 exterior walls. Use after filter_ground. Input snapshot mode must be '3d_points' with a reduced (cleaned) point count.",
    input_schema: {
      type: "object",
      properties: {
        tolerance_mm: {
          type: "number",
          description:
            "Wall fit tolerance in millimeters. Default 10 (PCA standard).",
        },
      },
    },
  },
  {
    name: "place_dimensions",
    description:
      "Places chained exterior or interior dimensions on the current plan per the firm KB. Use after extract_footprint_and_fit_walls. Input snapshot mode must be '2d_plan'.",
    input_schema: {
      type: "object",
      properties: {
        scope: {
          type: "string",
          enum: ["exterior", "interior"],
          description:
            "Which dimension scope to place. Default 'exterior'.",
        },
      },
    },
  },
  {
    name: "propose_plan",
    description:
      "Plan-mode only. Proposes a multi-step execution plan for the user to approve BEFORE any execution tools run. Use this when the user's request would require more than one of filter_ground, extract_footprint_and_fit_walls, or place_dimensions. Each step's rationale must be one short sentence explaining WHY the step is needed.",
    input_schema: {
      type: "object",
      properties: {
        steps: {
          type: "array",
          description:
            "Ordered list of execution steps. Steps must use only the execution tools and must be in the natural workflow order.",
          items: {
            type: "object",
            properties: {
              tool: {
                type: "string",
                enum: [
                  "filter_ground",
                  "extract_footprint_and_fit_walls",
                  "place_dimensions",
                ],
                description: "Which execution tool this step calls.",
              },
              args: {
                type: "object",
                description:
                  "Arguments to pass to the tool. May be {} if defaults are fine.",
              },
              rationale: {
                type: "string",
                description:
                  "One short sentence on WHY this step is in the plan.",
              },
            },
            required: ["tool", "rationale"],
          },
        },
      },
      required: ["steps"],
    },
  },
];

// --- Canned transitions ---------------------------------------------------

const CLEANED_POINT_COUNT = 95_000;
const RAW_POINT_COUNT = 312_000;
const DROPPED = RAW_POINT_COUNT - CLEANED_POINT_COUNT; // 217,000

const WALLS = [
  { id: "WALL-N", kind: "wall", detail: "15.02m N face · orthogonal" },
  { id: "WALL-E", kind: "wall", detail: "10.01m E face · orthogonal" },
  { id: "WALL-S", kind: "wall", detail: "15.00m S face · orthogonal" },
  { id: "WALL-W", kind: "wall", detail: "9.98m W face · orthogonal" },
];

const WALL_GEOMETRY = [
  { id: "WALL-N", a: [-7.51, 5.00], b: [7.51, 5.00], length_mm: 15020 },
  { id: "WALL-E", a: [7.51, 5.00], b: [7.51, -5.01], length_mm: 10010 },
  { id: "WALL-S", a: [7.51, -5.01], b: [-7.50, -5.01], length_mm: 15000 },
  { id: "WALL-W", a: [-7.50, -5.01], b: [-7.51, 5.00], length_mm: 9980 },
];

const EXTERIOR_DIMENSIONS = [
  { id: "DIM-N", kind: "dim_chain", detail: "N face · 15020mm · 1500mm offset" },
  { id: "DIM-E", kind: "dim_chain", detail: "E face · 10010mm · 1500mm offset" },
  { id: "DIM-S", kind: "dim_chain", detail: "S face · 15000mm · 1500mm offset" },
  { id: "DIM-W", kind: "dim_chain", detail: "W face · 9980mm · 1500mm offset" },
];

function runFilterGround(ctx: ToolContext): ToolResult {
  const snap = ctx.currentSnapshot;
  if (snap.mode !== "3d_points") {
    return {
      ok: false,
      error: `filter_ground requires a 3d_points snapshot, but current mode is '${snap.mode}'. Reset to the raw scan to clean again.`,
    };
  }
  if ((snap.pointCount ?? 0) <= CLEANED_POINT_COUNT) {
    return {
      ok: false,
      error: `filter_ground has already run on this snapshot (${snap.pointCount?.toLocaleString()} points). Proceed to extract_footprint_and_fit_walls.`,
    };
  }

  return {
    ok: true,
    diff: {
      before: {
        id: snap.id,
        description: snap.description,
        pointCount: snap.pointCount,
        mode: snap.mode,
      },
      after: {
        id: "snap-clean-1",
        description: `Cleaned scan · ${CLEANED_POINT_COUNT.toLocaleString()} structural points`,
        pointCount: CLEANED_POINT_COUNT,
        mode: "3d_points",
      },
      summary: `Dropped ${DROPPED.toLocaleString()} ground + vegetation returns; ${CLEANED_POINT_COUNT.toLocaleString()} structural points remain.`,
      affected: [
        { id: "GROUND", kind: "layer", detail: "ground + vegetation returns dropped (~217,000 points)" },
        { id: "BLDG-MASS", kind: "layer", detail: "building mass preserved (~78,000 points)" },
        { id: "BLDG-ROOF", kind: "layer", detail: "building roof preserved (~17,000 points)" },
      ],
    },
  };
}

function runExtractFootprintAndFitWalls(
  ctx: ToolContext,
  input: { tolerance_mm?: number },
): ToolResult {
  const snap = ctx.currentSnapshot;
  if (snap.mode !== "3d_points") {
    return {
      ok: false,
      error: `extract_footprint_and_fit_walls requires a cleaned 3d_points snapshot, but current mode is '${snap.mode}'.`,
    };
  }
  if ((snap.pointCount ?? Infinity) > CLEANED_POINT_COUNT * 1.2) {
    return {
      ok: false,
      error: `extract_footprint_and_fit_walls requires a cleaned scan first. Current point count ${snap.pointCount?.toLocaleString()} is too noisy. Run filter_ground.`,
    };
  }

  const tolerance = input?.tolerance_mm ?? 10;

  return {
    ok: true,
    diff: {
      before: {
        id: snap.id,
        description: snap.description,
        pointCount: snap.pointCount,
        mode: snap.mode,
      },
      after: {
        id: "snap-walls-1",
        description: "Fitted footprint · 4 exterior walls · 15.0m × 10.0m",
        pointCount: snap.pointCount,
        mode: "2d_plan",
        data: { walls: WALL_GEOMETRY },
      },
      summary: `Fit 4 exterior walls to PCA tolerance (${tolerance}mm). RMS residual: 7mm.`,
      affected: WALLS,
    },
  };
}

function runPlaceDimensions(
  ctx: ToolContext,
  input: { scope?: "exterior" | "interior" },
): ToolResult {
  const snap = ctx.currentSnapshot;
  if (snap.mode !== "2d_plan") {
    return {
      ok: false,
      error: `place_dimensions requires a 2d_plan snapshot (walls fitted), but current mode is '${snap.mode}'. Run extract_footprint_and_fit_walls first.`,
    };
  }
  const scope = input?.scope ?? "exterior";
  if (scope === "interior") {
    return {
      ok: false,
      error:
        "Interior dimensions require interior walls; only the exterior footprint is fitted. Run with scope='exterior'.",
    };
  }

  return {
    ok: true,
    diff: {
      before: {
        id: snap.id,
        description: snap.description,
        pointCount: snap.pointCount,
        mode: snap.mode,
      },
      after: {
        id: "snap-sheet-1",
        description:
          "Dimensioned site plan · PCA exterior chain dims · 1500mm offset",
        pointCount: snap.pointCount,
        mode: "sheet",
        data: {
          walls: WALL_GEOMETRY,
          dimensions: EXTERIOR_DIMENSIONS.map((d) => ({
            id: d.id,
            offset_mm: 1500,
            style: "tick",
            chain: true,
          })),
        },
      },
      summary:
        "Placed 8 chained exterior dimensions per PCA standard (1500mm offset, tick style).",
      affected: EXTERIOR_DIMENSIONS,
    },
  };
}

const VALID_PLAN_TOOLS: ReadonlySet<string> = new Set([
  "filter_ground",
  "extract_footprint_and_fit_walls",
  "place_dimensions",
]);

function runProposePlan(input: Record<string, unknown>): ToolResult {
  const rawSteps = Array.isArray(input.steps) ? input.steps : null;
  if (!rawSteps || rawSteps.length === 0) {
    return {
      ok: false,
      error:
        "propose_plan requires a non-empty `steps` array. Each step needs { tool, args, rationale }.",
    };
  }

  const steps: PlanStep[] = [];
  for (let i = 0; i < rawSteps.length; i++) {
    const raw = rawSteps[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") {
      return { ok: false, error: `Step ${i + 1} is not an object.` };
    }
    const tool = typeof raw.tool === "string" ? raw.tool : "";
    const rationale = typeof raw.rationale === "string" ? raw.rationale : "";
    const args =
      raw.args && typeof raw.args === "object"
        ? (raw.args as Record<string, unknown>)
        : {};
    if (!VALID_PLAN_TOOLS.has(tool)) {
      return {
        ok: false,
        error: `Step ${i + 1}: '${tool}' is not a valid execution tool.`,
      };
    }
    if (!rationale.trim()) {
      return {
        ok: false,
        error: `Step ${i + 1}: rationale is required (one short sentence).`,
      };
    }
    steps.push({
      index: i + 1,
      tool: tool as PlanStep["tool"],
      args,
      rationale,
    });
  }

  const id = `plan-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  return { ok: true, plan: { id, steps, status: "proposed" } };
}

export function runTool(
  name: string,
  input: unknown,
  ctx: ToolContext,
): ToolResult {
  const safeInput = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  switch (name) {
    case "filter_ground":
      return runFilterGround(ctx);
    case "extract_footprint_and_fit_walls":
      return runExtractFootprintAndFitWalls(ctx, {
        tolerance_mm:
          typeof safeInput.tolerance_mm === "number"
            ? (safeInput.tolerance_mm as number)
            : undefined,
      });
    case "place_dimensions":
      return runPlaceDimensions(ctx, {
        scope:
          safeInput.scope === "interior" || safeInput.scope === "exterior"
            ? (safeInput.scope as "interior" | "exterior")
            : undefined,
      });
    case "propose_plan":
      return runProposePlan(safeInput);
    default:
      return { ok: false, error: `Unknown tool: ${name}` };
  }
}
