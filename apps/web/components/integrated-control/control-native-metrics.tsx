import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { NativeDashboard } from "@/lib/types/control-native";
import { ACTIVE_TASK_STATES } from "./control-signals";

/** The task filters of a workspace's detail list. */
export type WorkspaceTaskFilter = "all" | "waiting";

/**
 * One figure on its own tile. A tile with a filter is a button that opens the
 * task list on that filter; the tile of the current filter is lifted off the
 * tile color so the filter is visible without reading the chip row.
 */
function Metric({
  label,
  value,
  onClick,
  active,
}: {
  label: string;
  value: ReactNode;
  onClick?: () => void;
  active?: boolean;
}) {
  const surface = active ? "border-border bg-muted" : "border-border bg-card hover:bg-muted/60";
  const body = (
    <>
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </>
  );
  if (onClick)
    return (
      <button
        type="button"
        aria-pressed={active}
        className={`block cursor-pointer rounded-md border p-2 text-center transition-colors [@media(pointer:coarse)]:min-h-11 ${surface}`}
        onClick={onClick}
      >
        {body}
      </button>
    );
  return <div className={`rounded-md border p-2 text-center ${surface}`}>{body}</div>;
}

/** One workspace's recorded figures; a figure that has a task filter opens it. */
export function NativeWorkspaceFigures({
  data,
  filter,
  onFilter,
}: {
  data: NativeDashboard;
  filter: WorkspaceTaskFilter | null;
  onFilter: (filter: WorkspaceTaskFilter) => void;
}) {
  const { t } = useTranslation();
  const items: [string, number, WorkspaceTaskFilter | null][] = [
    [
      "sidebar:controlSummary.kpi.inProgress",
      ACTIVE_TASK_STATES.reduce((n, state) => n + (data.tasks[state] ?? 0), 0),
      null,
    ],
    ["sidebar:controlSummary.kpi.running", data.sessions.RUNNING ?? 0, null],
    ["sidebar:controlSummary.kpi.waitingInput", data.waiting_input_tasks, null],
    ["sidebar:controlSummary.kpi.queued", data.queued_messages, null],
    ["sidebar:controlSummary.kpi.completed", data.completed_tasks_24h, null],
    [
      "sidebar:controlWorkspace.unarchivedTasks",
      Object.values(data.tasks).reduce((a, b) => a + b, 0),
      "all",
    ],
    ["sidebar:controlSummary.kpi.moves", data.transitions_24h, null],
    ["sidebar:controlSummary.compare.failed", data.sessions.FAILED ?? 0, null],
  ];
  return (
    <section data-testid="control-native-metrics">
      <div className="grid grid-cols-2 gap-1 px-2 pt-2 lg:grid-cols-4">
        {items.map(([key, value, next]) => (
          <Metric
            key={key}
            label={t(key)}
            value={value}
            active={Boolean(next && filter === next)}
            onClick={next ? () => onFilter(next) : undefined}
          />
        ))}
      </div>
    </section>
  );
}
