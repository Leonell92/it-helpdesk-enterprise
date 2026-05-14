import { Priority } from "@/lib/types";
import { cn } from "@/lib/utils";

const palette: Record<Priority, string> = {
  low: "bg-zinc-700 text-zinc-200",
  medium: "bg-blue-700/40 text-blue-200",
  high: "bg-amber-700/40 text-amber-200",
  critical: "bg-red-700/50 text-red-100 ring-1 ring-red-400/60",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={cn("rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide", palette[priority])}>
      {priority}
    </span>
  );
}
