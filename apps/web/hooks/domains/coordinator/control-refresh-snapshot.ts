import type { SessionCapacityObservation } from "@/lib/types/system";
import { parseStrictRfc3339Timestamp } from "@/lib/utils/strict-timestamp";
import type { ControlReadStatus } from "./use-control-resource";

/** A known observation with a valid, not-future time and a counted population. */
export function confirmedCapacity(observation?: SessionCapacityObservation) {
  const at = parseStrictRfc3339Timestamp(observation?.observed_at ?? "");
  return observation?.known &&
    at !== null &&
    Number(at / BigInt(1_000_000)) <= Date.now() + 5_000 &&
    Number.isSafeInteger(observation.in_use) &&
    Number(observation.in_use) >= 0
    ? observation
    : undefined;
}

export type CapacitySnapshot = {
  capacity?: SessionCapacityObservation;
  lastConfirmedCapacity?: SessionCapacityObservation;
  capacityStatus?: ControlReadStatus;
  capacityReceivedAt?: string;
};

/**
 * A transient capacity failure keeps the last dated response; a denied or
 * unsupported read clears it, including the last confirmed sample. A latest
 * unknown response replaces the current value but keeps the last confirmed one.
 */
export function retainCapacity(
  previous: CapacitySnapshot | undefined,
  capacity: SessionCapacityObservation | undefined,
  status: ControlReadStatus,
): CapacitySnapshot {
  const retained = status === "error";
  const allowed = status === "ready" || retained;
  return {
    capacity: retained ? previous?.capacity : capacity,
    capacityStatus: status,
    capacityReceivedAt: retained ? previous?.capacityReceivedAt : new Date().toISOString(),
    lastConfirmedCapacity:
      confirmedCapacity(capacity) ?? (allowed ? previous?.lastConfirmedCapacity : undefined),
  };
}
