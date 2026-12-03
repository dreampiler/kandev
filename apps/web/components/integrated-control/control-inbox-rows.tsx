import { useTranslation } from "react-i18next";
import { IconLifebuoy } from "@tabler/icons-react";
import { Button } from "@kandev/ui/button";
import Link from "@/components/routing/app-link";
import { NeedsYouInboxRow } from "@/components/needs-you-inbox/needs-you-inbox-row";
import { useLateClarificationMessage } from "@/hooks/use-late-clarification-message";
import { formatRelativeTime } from "@/lib/i18n/formats";
import { linkToTask } from "@/lib/links";
import { sessionDeliveryRecoveryReasonMessage } from "@/lib/services/session-recovery-service";
import type { ClarificationInboxBundle } from "@/lib/types/clarification-inbox";
import type { InboxRecoveryBlock } from "@/lib/types/inbox-recovery-blocks";

/** The existing Needs-you row, answered in place through the same claim path. */
export function ControlAnswerableRow({ bundle }: { bundle: ClarificationInboxBundle }) {
  const lateAnswer = useLateClarificationMessage(bundle.messages[0]);
  return (
    <NeedsYouInboxRow
      bundle={bundle}
      onLateAnswer={lateAnswer.send}
      lateAnswerState={lateAnswer.state}
    />
  );
}

/** An open recovery block; the decision itself is made on the task chat's recovery card. */
export function ControlRecoveryBlockRow({ block }: { block: InboxRecoveryBlock }) {
  const { t } = useTranslation();
  return (
    <div
      className="flex items-center gap-3 px-4 py-2.5"
      data-testid="control-inbox-recovery-row"
      data-block-id={block.block_id}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
        <IconLifebuoy className="h-4 w-4 text-warning" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {block.task_title || block.task_id}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {sessionDeliveryRecoveryReasonMessage(block.reason, t)}
        </span>
      </span>
      <span className="shrink-0 text-xs text-muted-foreground">
        {formatRelativeTime(block.created_at)}
      </span>
      <Button
        asChild
        variant="outline"
        size="sm"
        className="shrink-0 cursor-pointer max-md:min-h-11"
      >
        <Link
          href={linkToTask(block.task_id, { sessionId: block.session_id || undefined })}
          data-testid="control-inbox-recovery-open"
        >
          {t("sidebar:controlInbox.openDecision")}
        </Link>
      </Button>
    </div>
  );
}
