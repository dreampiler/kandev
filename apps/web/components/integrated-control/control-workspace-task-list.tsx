import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@kandev/ui/button";
import Link from "@/components/routing/app-link";
import { useNativeWorkspaceTasks } from "@/hooks/domains/coordinator/use-control-native";
import { NATIVE_TASK_LIMIT } from "@/lib/api/domains/control-native-api";
import { linkToTask, linkToTasks } from "@/lib/links";
import { formatDateTime } from "@/lib/i18n/formats";
import type { NativeTask } from "@/lib/types/control-native";
import { useIntegratedControl } from "./integrated-control-provider";
import { ControlReadState } from "./control-read-state";
import { sessionStateLabel, taskStateLabel } from "./control-format";
import type { WorkspaceTaskFilter } from "./control-native-metrics";

/** Rows shown before "Show all"; one read returns up to NATIVE_TASK_LIMIT. */
const PAGE_SIZE = 50;

export function ControlWorkspaceTaskList({
  workspaceId,
  filter,
}: {
  workspaceId: string;
  filter: WorkspaceTaskFilter;
}) {
  const { t } = useTranslation();
  const control = useIntegratedControl();
  const [showAll, setShowAll] = useState(false);
  const list = useNativeWorkspaceTasks(workspaceId, filter, control?.data);
  const rows = list.data?.tasks;
  const shown = showAll ? rows : rows?.slice(0, PAGE_SIZE);
  return (
    <div className="space-y-3 border-t p-3" data-testid="control-workspace-task-list">
      <ControlReadState {...list} />
      <ul className="divide-y">
        {shown?.map((row) => (
          <NativeTaskRow key={row.task_id} row={row} />
        ))}
      </ul>
      {rows && list.data && (
        <p className="text-xs text-muted-foreground">
          {t("sidebar:controlHistory.showingOf", { shown: shown?.length, total: list.data.total })}
          {list.data.truncated &&
            ` · ${t("sidebar:controlWorkspace.truncated", { limit: NATIVE_TASK_LIMIT })}`}
        </p>
      )}
      {rows && !showAll && rows.length > PAGE_SIZE && (
        <Button
          variant="link"
          className="cursor-pointer px-0 [@media(pointer:coarse)]:min-h-11"
          onClick={() => setShowAll(true)}
          data-testid="control-workspace-show-all"
        >
          {t("sidebar:controlHistory.showAll")}
        </Button>
      )}
      <Link
        className="inline-flex min-h-7 cursor-pointer items-center text-sm underline [@media(pointer:coarse)]:min-h-11"
        href={linkToTasks(workspaceId)}
      >
        {t("sidebar:controlWorkspace.openTasks")}
      </Link>
    </div>
  );
}

function NativeTaskRow({ row }: { row: NativeTask }) {
  const { t } = useTranslation();
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2 text-sm">
      <Link
        className="inline-flex min-h-7 min-w-0 cursor-pointer items-center break-words underline [@media(pointer:coarse)]:min-h-11"
        href={linkToTask(row.task_id, row.session_id ? { sessionId: row.session_id } : undefined)}
      >
        {row.title || row.task_id}
      </Link>
      {row.step_name && <span className="text-muted-foreground">{row.step_name}</span>}
      <span>{taskStateLabel(t, row.state)}</span>
      {row.session_state && (
        <span className="text-muted-foreground">
          {t("sidebar:controlSummary.column.session")}: {sessionStateLabel(t, row.session_state)}
        </span>
      )}
      <span className="text-muted-foreground tabular-nums">
        {t("sidebar:controlSummary.kpi.running")}: {row.running_sessions}
      </span>
      <time className="text-xs text-muted-foreground" dateTime={row.updated_at}>
        {t("sidebar:controlSummary.column.lastChange")}: {formatDateTime(row.updated_at)}
      </time>
    </li>
  );
}
