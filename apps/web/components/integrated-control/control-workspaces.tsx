import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@kandev/ui/button";
import { Card } from "@kandev/ui/card";
import Link from "@/components/routing/app-link";
import { useAppStore } from "@/components/state-provider";
import { useControlTaskSample } from "@/hooks/domains/coordinator/control-conversation-lists";
import type { NativeDashboard } from "@/lib/types/control-native";
import { useNativeDashboard } from "@/hooks/domains/coordinator/use-control-native";
import type { ControlWorkspace } from "@/hooks/domains/coordinator/use-integrated-control-data";
import { workspaceHomeHref } from "@/lib/navigation/workspace-home";
import { hasScope, SCOPE } from "@/lib/types/team-access";
import { useIntegratedControl } from "./integrated-control-provider";
import { NativeWorkspaceFigures, type WorkspaceTaskFilter } from "./control-native-metrics";
import { ControlReadState } from "./control-read-state";
import { ControlTaskActivity } from "./control-task-activity";
import { ControlWorkspaceSample } from "./control-workspace-sample";
import { ControlWorkspaceTaskList } from "./control-workspace-task-list";

/** The detail card of one workspace: its recorded figures and filtered task list. */
export function ControlWorkspaces({ workspaceId }: { workspaceId: string }) {
  const control = useIntegratedControl();
  const workspace = control?.data?.workspaces.find((item) => item.id === workspaceId);
  if (!workspace) return null;
  return (
    <div className="grid gap-3" data-testid="control-workspaces">
      <ControlWorkspaceCard workspace={workspace} />
    </div>
  );
}

function ControlWorkspaceCard({ workspace }: { workspace: ControlWorkspace }) {
  const { t } = useTranslation();
  const control = useIntegratedControl();
  const detail = useNativeDashboard(workspace.id, control?.data);
  const metrics = detail.data;
  // The task list API is the fallback when the recorded office reads are
  // unavailable; it is not read while they answer.
  const fallback = !metrics && detail.status !== "loading";
  const sample = useControlTaskSample(workspace.id, fallback ? control?.data : undefined);
  const [filter, setFilter] = useState<WorkspaceTaskFilter | null>(null);
  const total = metrics
    ? Object.values(metrics.tasks).reduce((a, b) => a + b, 0)
    : sample.data?.total;
  return (
    <Card
      className="w-full min-w-0 gap-0 overflow-hidden p-0"
      data-testid="control-workspace-card"
      aria-busy={detail.status === "loading" || Boolean(detail.refreshing)}
    >
      <ControlWorkspaceHeader workspace={workspace} total={total} />
      <WorkspaceFigures
        detail={detail}
        metrics={metrics}
        sample={sample}
        fallback={fallback}
        filter={filter}
        setFilter={setFilter}
      />
      <div className="px-4 pb-3 pt-2">
        <Button
          variant="ghost"
          size="sm"
          className="cursor-pointer [@media(pointer:coarse)]:min-h-11"
          aria-expanded={filter !== null}
          onClick={() => setFilter((current) => (current ? null : "all"))}
          data-testid="control-workspace-toggle"
        >
          {t(filter ? "sidebar:controlWorkspace.hideTasks" : "sidebar:controlWorkspace.showTasks")}
        </Button>
      </div>
      {filter && metrics && (
        <ControlWorkspaceTaskList key={filter} workspaceId={workspace.id} filter={filter} />
      )}
      {filter && fallback && sample.data && (
        <div className="border-t p-3">
          <ControlTaskActivity workspaceId={workspace.id} sample={sample.data} />
        </div>
      )}
    </Card>
  );
}

function WorkspaceFigures({
  detail,
  metrics,
  sample,
  fallback,
  filter,
  setFilter,
}: {
  detail: ReturnType<typeof useNativeDashboard>;
  metrics?: NativeDashboard;
  sample: ReturnType<typeof useControlTaskSample>;
  fallback: boolean;
  filter: WorkspaceTaskFilter | null;
  setFilter: (value: WorkspaceTaskFilter) => void;
}) {
  return (
    <>
      {(detail.status !== "ready" || detail.stale) && <ControlReadState {...detail} />}
      {metrics && <NativeWorkspaceFigures data={metrics} filter={filter} onFilter={setFilter} />}
      {fallback && sample.data && <ControlWorkspaceSample sample={sample.data} />}
      {fallback && sample.status !== "ready" && <ControlReadState {...sample} />}
    </>
  );
}

function ControlWorkspaceHeader({
  workspace,
  total,
}: {
  workspace: ControlWorkspace;
  total?: number;
}) {
  const { t } = useTranslation();
  const startupPage = useAppStore((state) => state.userSettings.startupPage);
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3">
        <Link
          href={workspaceHomeHref(workspace, startupPage)}
          className="inline-flex min-h-7 cursor-pointer items-center font-medium underline [@media(pointer:coarse)]:min-h-11"
        >
          {workspace.name}
        </Link>
        <span className="text-xs text-muted-foreground">
          {t(
            hasScope(workspace.scopes, SCOPE.workspaceManage)
              ? "sidebar:integratedControl.manageAccess"
              : "sidebar:integratedControl.readAccess",
          )}
        </span>
        <span className="text-sm">
          {t("sidebar:controlWorkspace.unarchivedTasks")}: {total ?? t("common:unknown")}
        </span>
      </div>
      {workspace.description && (
        <p className="whitespace-pre-wrap px-4 text-xs text-muted-foreground">
          {workspace.description}
        </p>
      )}
    </>
  );
}
