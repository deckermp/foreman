"use client";

import { ReactNode } from "react";

/**
 * RevitChrome — a faux Revit window-chrome wrapper.
 *
 * Everything except the `sidePanel` slot is a static screenshot (SVG). The
 * sidePanel is where the live Foreman chat mounts, simulating SketchPro's
 * actual product surface inside Revit.
 *
 * Layout:
 *   ┌──────────────────────────────────────────────────────────────┐
 *   │  ribbon (full width, ~120px)                                  │
 *   ├──────────────┬────────────────────────────────┬──────────────┤
 *   │ project      │ viewport (3D model screenshot) │ side panel   │
 *   │ browser      │                                │ (live Chat)  │
 *   │ (~240px)     │                                │ (~400px)     │
 *   └──────────────┴────────────────────────────────┴──────────────┘
 */
export type RevitChromeProps = {
  sidePanel: ReactNode;
  /** Width of the side panel slot, in px. Defaults to 400. */
  sidePanelWidth?: number;
};

export function RevitChrome({ sidePanel, sidePanelWidth = 400 }: RevitChromeProps) {
  return (
    <div className="flex h-full w-full flex-col bg-[#d4d4d4] text-[#1a1a1a]">
      {/* Ribbon */}
      <div className="h-[120px] shrink-0 overflow-hidden border-b border-[#a8a8a8] bg-[#e8e8e8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/revit-chrome/ribbon.svg"
          alt="Revit ribbon (Architecture tab)"
          className="block h-full w-full object-cover object-left"
          draggable={false}
        />
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        {/* Project browser */}
        <div className="w-[240px] shrink-0 overflow-hidden border-r border-[#a8a8a8] bg-[#f4f4f4]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/revit-chrome/project-browser.svg"
            alt="Revit project browser"
            className="block h-full w-full object-cover object-top"
            draggable={false}
          />
        </div>

        {/* Viewport */}
        <div className="relative min-w-0 flex-1 overflow-hidden bg-[#e6e8eb]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/revit-chrome/viewport.svg"
            alt="Revit 3D viewport showing the surveyed building"
            className="block h-full w-full object-cover object-center"
            draggable={false}
          />
          {/* Subtle "this is the part you're not interacting with" affordance */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-black/[0.03]" />
        </div>

        {/* Side panel — the only live element */}
        <div
          className="shrink-0 border-l-2 border-[#316195] bg-slate-950"
          style={{ width: sidePanelWidth }}
        >
          {/* Side-panel header (mimics SketchPro's docked panel chrome) */}
          <div className="flex h-7 items-center justify-between border-b border-[#a8a8a8] bg-[#dfe6ee] px-2">
            <div className="flex items-center gap-1.5 font-sans text-[11px] font-semibold text-[#316195]">
              <span className="inline-block h-2 w-2 rounded-sm bg-[#316195]" />
              Foreman for Revit
            </div>
            <span className="font-sans text-[11px] text-[#777]">×</span>
          </div>
          <div className="h-[calc(100%-1.75rem)]">{sidePanel}</div>
        </div>
      </div>

      {/* Status bar */}
      <div className="flex h-5 shrink-0 items-center justify-between border-t border-[#a8a8a8] bg-[#e8e8e8] px-3 font-sans text-[10px] text-[#5a5a5a]">
        <span>Ready</span>
        <div className="flex items-center gap-3">
          <span>1 : 100</span>
          <span>Main Model</span>
          <span>EPSG:32610</span>
        </div>
      </div>
    </div>
  );
}
