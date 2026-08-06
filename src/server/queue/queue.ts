import { Queue } from "bullmq";

import { createRedisConnection } from "@/server/queue/connection";

export const MESSAGING_QUEUE_NAME = "messaging";

let cachedQueue: Queue | null = null;

/**
 * Fila única que processa tanto os passos de sequências de follow-up quanto
 * as mensagens de campanhas de reativação — ambas são "envie essa mensagem
 * nesse momento", só muda o job data. Ver src/server/queue/worker.ts.
 */
export function getMessagingQueue(): Queue {
  if (!cachedQueue) {
    cachedQueue = new Queue(MESSAGING_QUEUE_NAME, { connection: createRedisConnection() });
  }
  return cachedQueue;
}
