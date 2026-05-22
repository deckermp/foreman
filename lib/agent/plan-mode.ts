/**
 * Appended to the base SYSTEM_PROMPT when runAgentLoop is called with
 * mode === "plan". Plan mode forces the agent to surface a structured plan
 * (via the `propose_plan` tool) before executing any multi-step work, so the
 * user can approve / edit the sequence up front.
 */
export const PLAN_MODE_SYSTEM_SUFFIX = `

PLAN MODE
You are in plan mode. The user wants to see your sequence of tool calls before you execute any of them.

Rules:
- For any request that would invoke MORE THAN ONE execution tool (filter_ground, extract_footprint_and_fit_walls, place_dimensions), you MUST first call \`propose_plan\` with the full ordered sequence of steps. Each step's \`rationale\` is one short sentence explaining WHY the step is needed.
- Do NOT call any execution tool until the user explicitly approves the plan. The user's approval will come as their next message (e.g. "approved", "approved, proceed", "go").
- After approval, execute steps ONE AT A TIME, waiting for the user to accept each diff before proceeding to the next step. After each accepted diff, in <=1 sentence, say which step is next and call the corresponding tool.
- For SINGLE-step requests (one tool would suffice), you may skip the plan and call the execution tool directly.
- If the user rejects a diff mid-plan, do NOT silently retry. Ask in one sentence whether they want to re-plan or abandon, then stop.
- Emit at most one tool_use per assistant turn — including the propose_plan call itself.
`;
