"use client";

import type { ReactNode } from "react";
import glossary from "@/lib/firm-kb/glossary.json";

const GLOSSARY = glossary as Record<string, string>;

export function getGlossaryDefinition(term: string): string | undefined {
  const key = term.trim().toLowerCase();
  return GLOSSARY[key];
}

export function getGlossaryTerms(): string[] {
  // Sort longest first so multi-word terms beat their substrings during auto-linking.
  return Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
}

export function GlossaryTerm({
  term,
  children,
}: {
  term: string;
  children: ReactNode;
}) {
  const def = getGlossaryDefinition(term);
  if (!def) return <>{children}</>;

  return (
    <span className="group relative inline cursor-help">
      <span className="underline decoration-cyan-400/50 decoration-dotted underline-offset-2">
        {children}
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 hidden w-[320px] max-w-[80vw] -translate-x-1/2 rounded-md border border-cyan-400/40 bg-slate-900 px-3 py-2 text-xs leading-snug text-slate-200 shadow-lg group-hover:block group-focus-within:block"
      >
        <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-cyan-300">
          {term}
        </span>
        {def}
      </span>
    </span>
  );
}

/**
 * Auto-link known glossary terms inside a plain text string.
 *
 * Rules:
 *  - Case-insensitive.
 *  - Only the FIRST occurrence per term per message gets wrapped (to avoid noise).
 *  - Longer terms are tried first so e.g. "exterior dim style" beats "exterior".
 *  - Returns a ReactNode array safe to splat into a parent element.
 */
export function autoLinkGlossary(text: string): ReactNode[] {
  type Segment = { text: string; linked: boolean };
  let segments: Segment[] = [{ text, linked: false }];

  for (const term of getGlossaryTerms()) {
    const next: Segment[] = [];
    let consumed = false;
    for (const seg of segments) {
      if (consumed || seg.linked) {
        next.push(seg);
        continue;
      }
      const lower = seg.text.toLowerCase();
      const idx = lower.indexOf(term);
      if (idx === -1) {
        next.push(seg);
        continue;
      }
      const before = seg.text.slice(0, idx);
      const match = seg.text.slice(idx, idx + term.length);
      const after = seg.text.slice(idx + term.length);
      if (before) next.push({ text: before, linked: false });
      next.push({ text: match, linked: true });
      if (after) next.push({ text: after, linked: false });
      consumed = true;
    }
    segments = next;
  }

  return segments.map((seg, i) => {
    if (!seg.linked) return <span key={i}>{seg.text}</span>;
    const term = seg.text.toLowerCase();
    return (
      <GlossaryTerm key={i} term={term}>
        {seg.text}
      </GlossaryTerm>
    );
  });
}
