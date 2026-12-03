import { useOptionalAppStore } from "@/components/state-provider";
import { useIntegratedControl } from "@/components/integrated-control/integrated-control-provider";
import { useNow } from "@/hooks/use-now";
import { LAUNCH_QUEUE_CAPACITY_STALE_AFTER_MS } from "@/lib/tasks/launch-queue-view-model";
import type { SessionCapacityObservation } from "@/lib/types/system";
import { parseStrictRfc3339Timestamp } from "@/lib/utils/strict-timestamp";

type Control = ReturnType<typeof useIntegratedControl>;

function sampledAtMs(observation?: SessionCapacityObservation) {
  const parsed = parseStrictRfc3339Timestamp(observation?.observed_at ?? "");
  return parsed === null ? NaN : Number(parsed / BigInt(1_000_000));
}

/** The later of the wall clock and the snapshot receipt, so a fast server clock is not "future". */
function displayTime(control: Control, now: number) {
  const receivedAt = Date.parse(control?.data?.receivedAt ?? "");
  return Number.isFinite(receivedAt) ? Math.max(now, receivedAt) : now;
}

function capacityReadFailed(control: Control) {
  return Boolean(control?.error || control?.data?.capacityStatus === "error");
}

/**
 * Whether a capacity observation can be shown as a current figure. An invalid
 * or future observation time makes the population unknown; a failed read, a
 * lost connection or an old observation makes it stale. A read in progress
 * does not.
 */
export function useControlCapacityFreshness(observation?: SessionCapacityObservation) {
  const control = useIntegratedControl();
  const now = useNow(5_000);
  const connected = useOptionalAppStore((state) => state.connection.status === "connected", true);
  const sampledAt = sampledAtMs(observation);
  const currentTime = displayTime(control, now);
  const validTime = Number.isFinite(sampledAt) && sampledAt <= currentTime + 5_000;
  const old = currentTime - sampledAt >= LAUNCH_QUEUE_CAPACITY_STALE_AFTER_MS;
  return {
    validTime,
    known: observation?.known === true && validTime,
    stale: !connected || capacityReadFailed(control) || old,
  };
}
