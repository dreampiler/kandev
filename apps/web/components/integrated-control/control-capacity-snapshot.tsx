import { useTranslation } from "react-i18next";
import Link from "@/components/routing/app-link";
import { useControlCapacityFreshness } from "@/hooks/domains/coordinator/use-control-capacity-freshness";
import { formatDateTime } from "@/lib/i18n/formats";
import { controlHref } from "@/lib/navigation/integrated-control";
import type { SessionCapacityObservation } from "@/lib/types/system";
import { ControlCapacityReadState } from "./control-capacity-read-state";

const UNKNOWN_KEY = "common:unknown";

export function observedCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function countLabel(value: unknown, known: boolean, unknown: string) {
  return known && observedCount(value) ? String(value) : unknown;
}

function freshnessKey(known: boolean, stale: boolean) {
  if (!known) return "sidebar:integratedControl.capacityUnavailable";
  if (stale) return "sidebar:integratedControl.capacityStale";
  return "sidebar:integratedControl.capacityCurrent";
}

/** Every grade named by either the limits or the in-use counts. */
export function capacityGrades(observation: SessionCapacityObservation) {
  return [
    ...new Set([
      ...Object.keys(observation.grade_limits ?? {}),
      ...Object.keys(observation.grade_in_use ?? {}),
    ]),
  ];
}

/** The full capacity reading: freshness, total, grades and board WIP waiting. */
export function ControlCapacitySnapshot({
  observation,
  lastConfirmed,
  wipWaiting,
}: {
  observation?: SessionCapacityObservation;
  lastConfirmed?: SessionCapacityObservation;
  wipWaiting?: number | null;
}) {
  const { t } = useTranslation();
  const unknown = t(UNKNOWN_KEY);
  const { validTime, known, stale } = useControlCapacityFreshness(observation);
  return (
    <section className="space-y-3" data-testid="control-capacity-snapshot">
      <ControlCapacityReadState lastConfirmed={lastConfirmed} />
      {!observation ? (
        <p>{t("sidebar:integratedControl.capacityUnavailable")}</p>
      ) : (
        <>
          {observation.policy === "all" && (
            <p className="text-xs text-muted-foreground">
              {t("sidebar:integratedControl.capacityScopeAll")}
            </p>
          )}
          <p
            data-testid="control-capacity-freshness"
            role="status"
            className="text-xs text-muted-foreground"
          >
            {t(freshnessKey(known, stale))}
          </p>
          {validTime && (
            <p className="text-xs text-muted-foreground">
              {t("sidebar:controlRefresh.capacityResponseAt")}:{" "}
              <time dateTime={observation.observed_at}>
                {formatDateTime(observation.observed_at, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                  second: "2-digit",
                  timeZoneName: "short",
                })}
              </time>
            </p>
          )}
          {!known && (
            <p className="text-sm text-muted-foreground">
              {t(
                validTime
                  ? "sidebar:controlInspection.noReason"
                  : "sidebar:controlInspection.invalidTime",
              )}
            </p>
          )}
          {!observation.enabled && <p>{t("sidebar:integratedControl.capacityDisabled")}</p>}
          <dl className="grid gap-1 text-sm">
            <div className="flex justify-between gap-3">
              <dt>{t("sidebar:integratedControl.capacityTotal")}</dt>
              <dd data-testid="control-capacity-total" className="tabular-nums">
                {countLabel(observation.in_use, known, unknown)}
                {observation.enabled && <> / {countLabel(observation.limit, true, unknown)}</>}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t("sidebar:integratedControl.waitingWip")}</dt>
              <dd className="tabular-nums" data-testid="control-capacity-waiting-wip">
                {observedCount(wipWaiting) ? wipWaiting : unknown}
              </dd>
            </div>
          </dl>
          {observation.policy === "all" && (
            <CapacityGrades observation={observation} known={known} />
          )}
          <Link
            className="inline-flex min-h-7 items-center text-sm underline [@media(pointer:coarse)]:min-h-11"
            href={controlHref("activity")}
          >
            {t("sidebar:controlInspection.openSessions")}
          </Link>
        </>
      )}
    </section>
  );
}

function CapacityGrades({
  observation,
  known,
}: {
  observation: SessionCapacityObservation;
  known: boolean;
}) {
  const { t } = useTranslation();
  const unknown = t(UNKNOWN_KEY);
  const grades = capacityGrades(observation);
  return (
    <div>
      <h3 className="text-sm font-medium">{t("sidebar:integratedControl.capacityGrades")}</h3>
      <dl className="grid gap-1 text-sm">
        {grades.map((grade) => (
          <div
            key={grade}
            className="flex justify-between gap-3"
            data-testid={`control-capacity-grade-${grade}`}
          >
            <dt className="break-all">{grade}</dt>
            <dd className="shrink-0 tabular-nums">
              {countLabel(observation.grade_in_use?.[grade], known, unknown)} /{" "}
              {countLabel(observation.grade_limits?.[grade], true, unknown)}
            </dd>
          </div>
        ))}
      </dl>
      {grades.length === 0 && <p className="text-sm">{unknown}</p>}
      {observation.needs_configuration && (
        <p className="text-sm text-amber-700 dark:text-amber-300">
          {t("sidebar:integratedControl.capacityGradeNeedsConfiguration")}
        </p>
      )}
    </div>
  );
}
