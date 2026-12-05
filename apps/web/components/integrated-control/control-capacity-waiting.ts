import type { NativeDashboard } from "@/lib/types/control-native";
import type { ControlRead } from "@/hooks/domains/coordinator/use-control-resource";

/**
 * Tasks waiting for a board WIP limit, summed over the visible workspaces.
 * The sum is returned only when every workspace read is current and carries
 * the figure; a missing, failed or retained read makes it unknown (null),
 * never zero.
 */
export function capacityWipWaiting(
  workspaceIds: string[],
  reads: Array<{ id: string } & ControlRead<NativeDashboard>> | undefined,
): number | null {
  const rows = [...new Set(workspaceIds)].map((id) => reads?.find((row) => row.id === id));
  const complete = rows.every(
    (row) =>
      row?.status === "ready" &&
      !row.stale &&
      Number.isSafeInteger(row.data?.wip_waiting_tasks) &&
      (row.data?.wip_waiting_tasks ?? -1) >= 0,
  );
  return complete ? rows.reduce((sum, row) => sum + (row?.data?.wip_waiting_tasks ?? 0), 0) : null;
}
