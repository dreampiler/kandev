import { useTranslation } from "react-i18next";
import type { ControlTaskSample } from "@/hooks/domains/coordinator/control-conversation-lists";

/**
 * Fallback figures when the recorded office reads are unavailable. They count
 * only the returned task sample, never the whole workspace, and say so.
 */
export function ControlWorkspaceSample({ sample }: { sample: ControlTaskSample }) {
  const { t } = useTranslation();
  const tasks = sample.items;
  const unknown = t("common:unknown");
  const statesKnown = tasks.every((task) => task.primary_session_state != null);
  const stateCount = (state: string) =>
    statesKnown ? tasks.filter((task) => task.primary_session_state === state).length : unknown;
  const generating = tasks.filter((task) => task.foreground_activity === "generating").length;
  const figures = [
    ["sidebar:controlSummary.state.running", stateCount("RUNNING")],
    ["sidebar:controlSummary.state.waiting", stateCount("WAITING_FOR_INPUT")],
    ["sidebar:controlSummary.state.failed", stateCount("FAILED")],
    // No generating task in the sample does not show that nothing generates.
    ["sidebar:controlWorkspace.sample.generating", generating > 0 ? generating : unknown],
  ] as const;
  return (
    <section className="space-y-2 px-4 pb-3 pt-2" data-testid="control-workspace-sample">
      <h3 className="text-sm font-medium">{t("sidebar:controlWorkspace.sample.title")}</h3>
      <p className="text-xs text-muted-foreground">
        {t("sidebar:controlWorkspace.sample.scope", { shown: tasks.length, total: sample.total })}
      </p>
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {figures.map(([key, count]) => (
          <div key={key} className="rounded-md border p-2 text-center">
            <dt className="text-xs text-muted-foreground">{t(key)}</dt>
            <dd className="text-lg font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
