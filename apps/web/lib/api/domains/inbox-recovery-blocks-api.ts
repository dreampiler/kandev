import { fetchJson, type ApiRequestOptions } from "../client";
import type { InboxRecoveryBlockPage } from "@/lib/types/inbox-recovery-blocks";

// The first page of a workspace's open recovery blocks; `truncated` says more exist.
export function listInboxRecoveryBlocks(
  workspaceId: string,
  options?: ApiRequestOptions,
): Promise<InboxRecoveryBlockPage> {
  return fetchJson<InboxRecoveryBlockPage>(
    `/api/v1/clarification-inbox/recovery-blocks?workspace_id=${encodeURIComponent(workspaceId)}`,
    options,
  );
}
