import { Viewer } from "@/lib/scene/Viewer";
import { Chat } from "@/lib/ui/Chat";
import { Inspector } from "@/lib/ui/Inspector";

export default function DemoPage() {
  return (
    <div className="flex h-dvh w-dvw flex-col bg-[#070a10] text-zinc-100">
      <header className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
        <div className="flex items-baseline gap-3">
          <div className="text-sm font-semibold tracking-tight">Foreman</div>
          <div className="text-[11px] text-zinc-500">
            scan → model → documentation
          </div>
        </div>
        <div className="text-[11px] text-zinc-500">
          synthetic survey · v0 day 1
        </div>
      </header>
      <div
        className="grid flex-1 min-h-0"
        style={{ gridTemplateColumns: "60% 25% 15%" }}
      >
        <Viewer />
        <Chat />
        <Inspector />
      </div>
    </div>
  );
}
