"use client";

export function Inspector() {
  return (
    <div className="flex h-full flex-col border-l border-zinc-800 bg-[#0b0e14]">
      <div className="border-b border-zinc-800 px-4 py-3">
        <div className="text-xs font-medium uppercase tracking-widest text-zinc-400">
          Inspector
        </div>
        <div className="text-[11px] text-zinc-600">Scene state</div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-xs">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">
            Mode
          </div>
          <div className="text-zinc-200">3d_points</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">
            Source
          </div>
          <div className="text-zinc-200">drone_2026_05_20.las (synthetic)</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">
            Point count
          </div>
          <div className="text-zinc-200">~300,000</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">
            Firm
          </div>
          <div className="text-zinc-200">Pacific Coast Architects</div>
        </div>
      </div>
      <div className="border-t border-zinc-800 px-4 py-3 text-[11px] text-zinc-600">
        Diff history will live here (Day 2).
      </div>
    </div>
  );
}
