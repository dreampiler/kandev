import { useCallback } from "react";
import type { ApiRequestOptions } from "@/lib/api/client";
import { listTasksByWorkspace } from "@/lib/api/domains/kanban-api";
import { NativeControlContractError } from "@/lib/api/domains/control-native-api";
import { listQuickChatSessions } from "@/lib/api/domains/workspace-api";
import type { Task } from "@/lib/types/http";
import { useControlResource } from "./use-control-resource";

/** How many of the most recently updated tasks a workspace sample reads. */
export const CONTROL_TASK_SAMPLE_SIZE = 20;

/**
 * The newest unarchived tasks of one workspace from the existing task list
 * API, with that API's total. The sample is for navigation and for the
 * fallback figures when the recorded office reads are unavailable; it never
 * stands for the whole workspace.
 */
export type ControlTaskSample = { total: number; items: Task[] };

export async function readControlTaskSample(
  workspaceId: string,
  options: ApiRequestOptions,
): Promise<ControlTaskSample> {
  const { total, tasks } = await listTasksByWorkspace(
    workspaceId,
    { page: 1, pageSize: CONTROL_TASK_SAMPLE_SIZE, includeArchived: false },
    options,
  );
  if (!Number.isSafeInteger(total) || total < 0) {
    // i18n-exempt: transport diagnostic; rendered copy is localized.
    throw new NativeControlContractError("Unsupported task list total");
  }
  return { total, items: tasks.filter((task) => task.workspace_id === workspaceId) };
}

/** One workspace's task sample, following the page's refresh revision. */
export function useControlTaskSample(workspaceId: string, revision: object | undefined) {
  const read = useCallback(
    (signal: AbortSignal) =>
      readControlTaskSample(workspaceId, { cache: "no-store", init: { signal } }),
    [workspaceId],
  );
  return useControlResource(read, revision);
}

/** Restorable independent chat tabs for one selected workspace. */
export function useControlIndependentConversations(
  workspaceId: string,
  revision: object | undefined,
) {
  const read = useCallback(
    async (signal: AbortSignal) => {
      const result = await listQuickChatSessions(workspaceId, {
        cache: "no-store",
        init: { signal },
      });
      return result.sessions.filter(
        (item) => item.workspace_id === workspaceId && item.kind === "chat",
      );
    },
    [workspaceId],
  );
  return useControlResource(read, revision);
}
