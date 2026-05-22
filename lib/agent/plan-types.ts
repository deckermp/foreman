export type PlanToolName =
  | "filter_ground"
  | "extract_footprint_and_fit_walls"
  | "place_dimensions";

export type PlanStep = {
  /** 1-based index of the step in the plan. */
  index: number;
  /** The execution tool the agent intends to call for this step. */
  tool: PlanToolName;
  /** Arguments to pass to that tool. */
  args: Record<string, unknown>;
  /** One short sentence on WHY this step is in the plan. */
  rationale: string;
};

export type PlanStatus = "proposed" | "approved" | "executing" | "done";

export type Plan = {
  id: string;
  steps: PlanStep[];
  status?: PlanStatus;
};
