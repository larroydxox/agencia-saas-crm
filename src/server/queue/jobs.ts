import type { MessageChannel } from "@prisma/client";

import { getMessagingQueue } from "@/server/queue/queue";

export interface SequenceStepJobData {
  type: "sequence-step";
  tenantId: string;
  enrollmentId: string;
  stepId: string;
}

export interface ReactivationMessageJobData {
  type: "reactivation-message";
  tenantId: string;
  leadId: string;
  campaignId: string;
  channel: MessageChannel;
  templateId: string;
}

export type QueueJobData = SequenceStepJobData | ReactivationMessageJobData;

export async function enqueueSequenceStep(data: SequenceStepJobData, delayMs: number) {
  const queue = getMessagingQueue();
  await queue.add("sequence-step", data, { delay: Math.max(0, delayMs), removeOnComplete: 500, removeOnFail: 500 });
}

export async function enqueueReactivationMessage(data: ReactivationMessageJobData) {
  const queue = getMessagingQueue();
  await queue.add("reactivation-message", data, { removeOnComplete: 500, removeOnFail: 500 });
}
