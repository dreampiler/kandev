import type { ClarificationInboxBundle } from "@/lib/types/clarification-inbox";
import type { FailedInboxRow } from "@/lib/types/failed-inbox";
import type { InboxRecoveryBlock } from "@/lib/types/inbox-recovery-blocks";

export type ControlInboxReadStatus = "ready" | "denied" | "unsupported" | "error";

export type ControlInboxSection<T> = {
  status: ControlInboxReadStatus;
  items: T[];
  truncated: boolean;
};

/** One workspace's Needs-you reads; a section that failed carries its status, never zero rows. */
export type ControlInboxWorkspaceRead = {
  workspaceId: string;
  answerable: ControlInboxSection<ClarificationInboxBundle>;
  recovery: ControlInboxSection<InboxRecoveryBlock>;
  failed: ControlInboxSection<FailedInboxRow>;
};

export type ControlInboxSectionKey = "answerable" | "recovery" | "failed";
export const CONTROL_INBOX_SECTIONS: ControlInboxSectionKey[] = [
  "answerable",
  "recovery",
  "failed",
];

export type ControlInboxGroup<T> = ControlInboxSection<T> & { workspaceId: string };

export type ControlInboxCounts = {
  /** Questions to answer plus recovery decisions; failed tasks are listed, not counted. */
  pending: number;
  answerable: number;
  recovery: number;
  failed: number;
  /** True when a counted section of some workspace could not be read or was truncated. */
  partial: boolean;
};

export type WorkspaceInboxFigures = {
  answerable: number;
  recovery: number;
  /** The oldest waiting item's instant, for the attention row's duration. */
  oldest?: string;
};

type Dated = { created_at?: string; failure_instant?: string };

function itemInstant(item: Dated): number {
  const time = Date.parse(item.created_at ?? item.failure_instant ?? "");
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

/** Per-section groups in workspace order, keeping only workspaces with rows or a failed read. */
export function groupInboxSection<T extends Dated>(
  reads: ControlInboxWorkspaceRead[],
  pick: (read: ControlInboxWorkspaceRead) => ControlInboxSection<T>,
): ControlInboxGroup<T>[] {
  return reads
    .map((read) => ({ workspaceId: read.workspaceId, ...pick(read) }))
    .filter((group) => group.status !== "ready" || group.items.length > 0)
    .map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => itemInstant(a) - itemInstant(b)),
    }));
}

export function countInbox(reads: ControlInboxWorkspaceRead[]): ControlInboxCounts {
  const counts = { pending: 0, answerable: 0, recovery: 0, failed: 0, partial: false };
  for (const read of reads)
    for (const key of CONTROL_INBOX_SECTIONS) {
      const section = read[key];
      counts[key] += section.items.length;
      const counted = key !== "failed";
      if (counted && (section.status !== "ready" || section.truncated)) counts.partial = true;
    }
  counts.pending = counts.answerable + counts.recovery;
  return counts;
}

/** What each workspace is waiting on a person for; workspaces with nothing are omitted. */
export function workspaceInboxFigures(
  reads: ControlInboxWorkspaceRead[],
): Record<string, WorkspaceInboxFigures> {
  const result: Record<string, WorkspaceInboxFigures> = {};
  for (const read of reads) {
    const answerable = read.answerable.items.length;
    const recovery = read.recovery.items.length;
    if (answerable + recovery === 0) continue;
    const oldest = [...read.answerable.items, ...read.recovery.items]
      .map((item) => item.created_at)
      .filter((value) => !Number.isNaN(Date.parse(value)))
      .sort((a, b) => Date.parse(a) - Date.parse(b))[0];
    result[read.workspaceId] = { answerable, recovery, oldest };
  }
  return result;
}
