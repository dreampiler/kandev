// GET /api/v1/clarification-inbox/recovery-blocks: open session recovery
// blocks waiting on an operator decision. The decision stays on the task chat.
export type InboxRecoveryBlock = {
  block_id: string;
  task_id: string;
  task_title: string;
  session_id: string;
  session_state: string;
  reason: string;
  consumer_reference?: string;
  created_at: string;
  updated_at: string;
};

export type InboxRecoveryBlockPage = {
  blocks: InboxRecoveryBlock[];
  count: number;
  truncated: boolean;
  next_cursor?: string;
};
