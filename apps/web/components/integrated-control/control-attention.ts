import type { NativeTask } from "@/lib/types/control-native";
import { taskSignal } from "./control-signals";
import type { RepeatedMoves } from "./control-step-moves";
import type { WorkspaceInboxFigures } from "./control-inbox-model";

export type AttentionKind = "question" | "repeat" | "failed" | "config";

export type AttentionItem = {
  kind: AttentionKind;
  scope: "task" | "workspace" | "global";
  workspaceId?: string;
  task?: NativeTask;
  repeat?: RepeatedMoves;
  /** For a question row: what the workspace's Needs-you inbox is waiting on. */
  inbox?: WorkspaceInboxFigures;
  /** For the coordinator rule: how many workspaces have none. */
  workspaceCount?: number;
};

export type AttentionInput = {
  workspaceIds: string[];
  tasks: NativeTask[];
  repeats: Map<string, RepeatedMoves>;
  coordinators: { enabled: boolean; known: boolean; total: number };
  /** Needs-you figures per workspace; absent when the inbox is off or not read. */
  inbox?: Record<string, WorkspaceInboxFigures>;
};

const ORDER: Record<AttentionKind, number> = { question: 0, repeat: 1, failed: 2, config: 3 };

/**
 * The rows the overview raises for a person, from recorded state only: a
 * workspace whose Needs-you inbox holds questions or recovery decisions
 * (listed first), a task moving between steps at the repeat rate, a failed primary session on
 * unfinished work, and coordinators switched on with none configured. Each
 * task appears once, under its most urgent signal.
 */
export function buildAttention(input: AttentionInput): AttentionItem[] {
  const items: AttentionItem[] = [];
  const repeating = new Set(input.repeats.keys());
  const seen = new Set<string>();
  for (const workspaceId of input.workspaceIds) {
    const inbox = input.inbox?.[workspaceId];
    if (inbox) items.push({ kind: "question", scope: "workspace", workspaceId, inbox });
  }
  for (const task of input.tasks) {
    seen.add(task.task_id);
    const signal = taskSignal(task, repeating);
    if (signal !== "repeat" && signal !== "failed") continue;
    items.push({
      kind: signal,
      scope: "task",
      workspaceId: task.workspace_id,
      task,
      repeat: input.repeats.get(task.task_id),
    });
  }
  // A repeating task outside the loaded rows (archived, or past the page) still counts.
  for (const repeat of input.repeats.values()) {
    if (seen.has(repeat.taskId)) continue;
    items.push({ kind: "repeat", scope: "task", workspaceId: repeat.workspaceId, repeat });
  }
  const { enabled, known, total } = input.coordinators;
  if (enabled && known && total === 0 && input.workspaceIds.length > 0)
    items.push({ kind: "config", scope: "global", workspaceCount: input.workspaceIds.length });
  return items.sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || since(a) - since(b));
}

/** When the condition was last recorded as changing; earlier sorts first. */
function since(item: AttentionItem): number {
  const value = item.task?.updated_at ?? item.repeat?.end ?? item.inbox?.oldest;
  const time = value ? Date.parse(value) : NaN;
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

export function countAttention(items: AttentionItem[]): Record<AttentionKind | "all", number> {
  const counts = { all: items.length, question: 0, repeat: 0, failed: 0, config: 0 };
  for (const item of items) counts[item.kind] += 1;
  return counts;
}
