---
status: active
system: agents
created: 2026-10-20
updated: 2026-12-10
owners:
  - kandev
---

# Session Memory Guard Requirements

## Overview

When `features.sessionMemoryGuard` is on, a new agent process is not started
while the host is short of memory, so running sessions are not pushed into
swap, allocation failures, or a host watchdog restart. The hold reuses the
session concurrency ceiling queue and never applies to a manual launch.

## Requirements

### REQ-AGENTS-SESSION-CEILING-004: Hold launches under host memory pressure

**Intent:** When enabled, a new agent process is not started while the host is
short of memory, so running sessions are not pushed into swap, allocation
failures, or a host watchdog restart.

#### Acceptance criteria

- **AC-AGENTS-SESSION-CEILING-004.1:** When `features.sessionMemoryGuard` is on
  and host available physical memory is below the configured floor or system
  commit charge is above the configured ceiling, an automatic launch that would
  add an agent process shall be deferred through the existing ceiling queue
  with the `memory_pressure` reason, whether or not the session-count ceiling
  is enabled. Its card note shall describe the host condition rather than a
  session count.
- **AC-AGENTS-SESSION-CEILING-004.2:** A manual launch (a user-initiated start,
  resume, or prompt, including when the admitted population cannot be read), a
  prompt or resume into an already counted session, a dynamic-route hand-off of
  a counted session, running turns, and Office coordinator conversations shall
  not be held by memory pressure, and a manual launch shall not read the host.
- **AC-AGENTS-SESSION-CEILING-004.3:** A deferred launch shall be replayed by the
  existing retry sweep once the host is no longer under pressure.
- **AC-AGENTS-SESSION-CEILING-004.4:** When host memory cannot be read or the
  platform reports an incomplete reading, launches shall proceed and one warning
  per failure streak shall be logged.
- **AC-AGENTS-SESSION-CEILING-004.5:** The flag shall be off in every shipped
  profile. With it off, the host shall not be read and admission shall be
  unchanged. `KANDEV_SESSION_MEMORY_MIN_AVAILABLE_MB` (default 8192) and
  `KANDEV_SESSION_MEMORY_MAX_COMMIT_PERCENT` (default 75) shall set the
  thresholds; an invalid value shall keep its default.

## System design

- [Session memory guard](../system-design/session-memory-guard.md)
