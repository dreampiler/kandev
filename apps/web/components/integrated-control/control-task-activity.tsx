import { useTranslation } from "react-i18next";
import Link from "@/components/routing/app-link";
import type { ControlTaskSample } from "@/hooks/domains/coordinator/control-conversation-lists";
import { linkToTask, linkToTasks } from "@/lib/links";
import { formatDateTime } from "@/lib/i18n/formats";
import type { Task } from "@/lib/types/http";
import { formatTaskSessionStateLabel } from "@/lib/ui/state-labels";

/**
 * The newest unarchived tasks of one workspace from the existing task list,
 * shown when the recorded task read is unavailable. It is a navigation
 * sample, not the workspace's whole task population.
 */
export function ControlTaskActivity({
  workspaceId,
  sample,
}: {
  workspaceId: string;
  sample: ControlTaskSample;
}) {
  const { t } = useTranslation();
  return (
    <section className="space-y-2" data-testid="control-task-activity">
      <h3 className="text-sm font-medium">{t("sidebar:tasks")}</h3>
      <p className="text-xs text-muted-foreground">
        {t("sidebar:controlHistory.showingOf", { shown: sample.items.length, total: sample.total })}
      </p>
      <ul className="divide-y">
        {sample.items.map((task) => (
          <ControlTaskRow key={task.id} task={task} />
        ))}
        {sample.total === 0 && (
          <li className="py-3 text-sm">{t("sidebar:controlSummary.board.empty")}</li>
        )}
      </ul>
      <Link
        className="inline-flex min-h-7 items-center text-sm underline [@media(pointer:coarse)]:min-h-11"
        href={linkToTasks(workspaceId)}
      >
        {t("sidebar:controlWorkspace.openTasks")}
      </Link>
    </section>
  );
}

function ControlTaskRow({ task }: { task: Task }) {
  const { t } = useTranslation();
  const unknown = t("common:unknown");
  return (
    <li className="space-y-1 py-2">
      <Link
        className="inline-flex min-h-7 max-w-full items-center break-words text-sm font-medium underline [@media(pointer:coarse)]:min-h-11"
        href={linkToTask(task.id, { sessionId: task.primary_session_id ?? undefined })}
      >
        {task.title}
      </Link>
      <p className="text-xs text-muted-foreground">
        {t("sidebar:controlSummary.column.session")}:{" "}
        {formatTaskSessionStateLabel(task.primary_session_state) || unknown} ·{" "}
        {t("sidebar:integratedControl.agentProfile")}: {task.primary_agent_name || unknown} ·{" "}
        <time dateTime={task.updated_at}>{formatDateTime(task.updated_at)}</time>
      </p>
    </li>
  );
}
