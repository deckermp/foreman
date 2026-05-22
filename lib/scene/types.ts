export type SceneMode = "3d_points" | "2d_plan" | "sheet";

export type SceneSnapshot = {
  id: string;
  description: string;
  mode: SceneMode;
  pointCount?: number;
  data?: unknown;
};

export type AffectedItem = {
  id: string;
  kind: string;
  detail: string;
};

export type DiffResult = {
  id: string;
  toolName: string;
  before: SceneSnapshot;
  after: SceneSnapshot;
  summary: string;
  affected: AffectedItem[];
};
