import type { NextRequest } from "next/server";
import { runCase } from "@/lib/eval/runner";
import type { EvalCase } from "@/lib/eval/types";

// Static imports keep the cases bundled and the route runtime simple — no fs
// access needed in production. Add new cases here when you author them.
import scanCleanup from "@/lib/eval/cases/scan-cleanup.json";
import dimensionExterior from "@/lib/eval/cases/dimension-exterior.json";
import titleblockConformance from "@/lib/eval/cases/titleblock-conformance.json";
import errorRecovery from "@/lib/eval/cases/error-recovery.json";
import undoCorrectness from "@/lib/eval/cases/undo-correctness.json";

export const runtime = "nodejs";

const CASES: EvalCase[] = [
  scanCleanup as EvalCase,
  dimensionExterior as EvalCase,
  titleblockConformance as EvalCase,
  errorRecovery as EvalCase,
  undoCorrectness as EvalCase,
];

export async function GET() {
  // Useful for quick smoke / discovery — lists case metadata without running.
  return Response.json({
    cases: CASES.map((c) => ({ id: c.id, name: c.name, description: c.description })),
  });
}

export async function POST(req: NextRequest) {
  let body: { caseIds?: string[] } = {};
  try {
    body = await req.json();
  } catch {
    // empty body == run everything
  }

  const wanted = body.caseIds && body.caseIds.length > 0
    ? CASES.filter((c) => body.caseIds!.includes(c.id))
    : CASES;

  // Promise.all is fine here: 5 cases, 8-15s total wall-clock. If this ever
  // gets to ~200 cases we'd batch with a worker pool and emit progress over
  // SSE; the harness shape would not change.
  const results = await Promise.all(wanted.map((c) => runCase(c)));

  return Response.json({ results });
}
