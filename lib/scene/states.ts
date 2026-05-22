import type { SceneSnapshot } from "./types";

export enum WorkflowStep {
  RAW_SCAN = 0,
  CLEAN_RETURNS = 1,
  MATCH_SURVEY = 2,
  PROJECT_TOP_DOWN = 3,
  FIT_WALLS = 4,
  DRAFT_SITE_PLAN = 5,
}

export const STEPS: { id: WorkflowStep; label: string; short: string }[] = [
  { id: WorkflowStep.RAW_SCAN, label: "Raw scan", short: "RAW SCAN" },
  { id: WorkflowStep.CLEAN_RETURNS, label: "Clean returns", short: "CLEAN" },
  { id: WorkflowStep.MATCH_SURVEY, label: "Match survey control", short: "MATCH SURVEY" },
  { id: WorkflowStep.PROJECT_TOP_DOWN, label: "Project top-down", short: "TOP-DOWN" },
  { id: WorkflowStep.FIT_WALLS, label: "Fit walls", short: "FIT WALLS" },
  { id: WorkflowStep.DRAFT_SITE_PLAN, label: "Draft site plan", short: "SHEET" },
];

export const stepFromSnapshot = (snapshot: SceneSnapshot): WorkflowStep => {
  if (snapshot.mode === "sheet") return WorkflowStep.DRAFT_SITE_PLAN;
  if (snapshot.mode === "2d_plan") return WorkflowStep.FIT_WALLS;
  if (snapshot.pointCount && snapshot.pointCount < 120_000) return WorkflowStep.CLEAN_RETURNS;
  return WorkflowStep.RAW_SCAN;
};

export const initialSnapshot: SceneSnapshot = {
  id: "snap-0",
  description: "Raw drone LIDAR scan, synthetic site survey",
  mode: "3d_points",
  pointCount: 312_000,
};
