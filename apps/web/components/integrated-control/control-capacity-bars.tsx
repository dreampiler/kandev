import { useTranslation } from "react-i18next";
import { useControlCapacityFreshness } from "@/hooks/domains/coordinator/use-control-capacity-freshness";
import { useNativeDashboards } from "@/hooks/domains/coordinator/use-control-native";
import type { ControlView } from "@/lib/navigation/integrated-control";
import type { SessionCapacityObservation } from "@/lib/types/system";
import {
  capacityGrades,
  ControlCapacitySnapshot,
  observedCount,
} from "./control-capacity-snapshot";
import { capacityWipWaiting } from "./control-capacity-waiting";
import { useIntegratedControl } from "./integrated-control-provider";

const count = (value: unknown): number | null => (observedCount(value) ? value : null);

/** One usage bar per capacity grade: in use against its limit. */
export function ControlCapacityBars({ observation }: { observation?: SessionCapacityObservation }) {
  const { t } = useTranslation();
  const { known } = useControlCapacityFreshness(observation);
  if (!observation) return null;
  const unknown = t("common:unknown");
  return (
    <div className="grid gap-1" data-testid="control-capacity-bars">
      {capacityGrades(observation).map((grade) => {
        const used = known ? count(observation.grade_in_use?.[grade]) : null;
        const limit = count(observation.grade_limits?.[grade]);
        const width = used !== null && limit ? Math.min(100, (used / limit) * 100) : 0;
        return (
          <div
            key={grade}
            className="grid grid-cols-[minmax(0,5rem)_1fr_auto] items-center gap-2 font-mono text-xs text-muted-foreground"
            data-testid={`control-capacity-bar-${grade}`}
          >
            <span className="truncate" title={grade}>
              {grade}
            </span>
            <span className="h-1.5 overflow-hidden rounded bg-muted">
              <span className="block h-full bg-primary" style={{ width: `${width}%` }} />
            </span>
            <span className="tabular-nums">
              {used ?? unknown}/{limit ?? unknown}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** The capacity panel folded to one line and its bars; full detail stays one click away. */
export function ControlCapacityLine({
  observation,
  lastConfirmed,
  wipWaiting,
}: {
  observation?: SessionCapacityObservation;
  lastConfirmed?: SessionCapacityObservation;
  wipWaiting?: number | null;
}) {
  const { t } = useTranslation();
  const { known } = useControlCapacityFreshness(observation);
  const unknown = t("common:unknown");
  const used = known ? count(observation?.in_use) : null;
  const wip = count(wipWaiting);
  return (
    <section className="space-y-2 rounded-lg border p-3" data-testid="control-capacity-line">
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="font-medium">{t("sidebar:integratedControl.capacityTitle")}</span>
        <span className="tabular-nums" data-testid="control-capacity-line-running">
          {t("sidebar:controlSummary.capacityRunning", {
            used: used ?? unknown,
            limit: observation?.enabled ? observation.limit : unknown,
          })}
        </span>
        <span className="tabular-nums">
          {t("sidebar:integratedControl.waitingWip")}: {wip ?? unknown}
        </span>
      </p>
      <ControlCapacityBars observation={observation} />
      <details className="text-xs">
        <summary className="min-h-7 cursor-pointer text-muted-foreground [@media(pointer:coarse)]:min-h-11">
          {t("sidebar:controlSummary.capacityDetails")}
        </summary>
        <div className="pt-2">
          <ControlCapacitySnapshot
            observation={observation}
            lastConfirmed={lastConfirmed}
            wipWaiting={wipWaiting}
          />
        </div>
      </details>
    </section>
  );
}

/**
 * The capacity line for views that do not carry the workspace comparison:
 * the activity board, and the overview when Office is off. With Office on the
 * overview shows the line above its comparison table instead.
 */
export function ControlCapacityViewLine({
  view,
  workspaceIds,
}: {
  view: ControlView;
  workspaceIds: string[];
}) {
  const control = useIntegratedControl();
  const officeEnabled = Boolean(control?.officeEnabled);
  const active = view === "activity" && officeEnabled;
  const ids = active ? workspaceIds : [];
  const dashboards = useNativeDashboards(ids, active ? control?.data : undefined);
  if (!control?.data) return null;
  if (view !== "activity" && (view !== "overview" || officeEnabled)) return null;
  return (
    <ControlCapacityLine
      observation={control.data.capacity}
      lastConfirmed={control.data.lastConfirmedCapacity}
      wipWaiting={active ? capacityWipWaiting(ids, dashboards.data) : null}
    />
  );
}
