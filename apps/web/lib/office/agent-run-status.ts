import type { TFunction } from "i18next";

// Catalog keys, not copy: the record keys are wire run statuses and stay untranslated.
const AGENT_RUN_STATUS_LABEL_KEYS: Record<string, string> = {
  queued: "office:runStatusQueued",
  claimed: "office:runStatusClaimed",
  finished: "office:runStatusFinished",
  failed: "office:runStatusFailed",
  cancelled: "office:runStatusCancelled",
};

export function agentRunStatusLabel(t: TFunction, status: string): string {
  const key = AGENT_RUN_STATUS_LABEL_KEYS[status];
  return key ? t(key) : t("common:unknown");
}
