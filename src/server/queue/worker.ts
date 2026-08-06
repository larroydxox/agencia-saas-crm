/**
 * Processo standalone que consome a fila de mensagens (BullMQ + Redis).
 * Roda separado do servidor Next.js: `npm run worker`.
 *
 * Em produção (Vercel), isso precisa rodar em algum lugar com processo de
 * longa duração — Vercel Functions não servem pra isso. Opções: um dyno/
 * serviço separado (Railway, Render, Fly.io) rodando `npm run worker`, ou
 * trocar por um cron externo que chama uma rota /api/queue/tick. Ver
 * INTEGRATIONS-TODO.md.
 */
import "dotenv/config";
import { Worker, type Job } from "bullmq";

import { createRedisConnection } from "@/server/queue/connection";
import { MESSAGING_QUEUE_NAME } from "@/server/queue/queue";
import type { QueueJobData } from "@/server/queue/jobs";
import { processSequenceStepJob } from "@/server/queue/processors/sequence-step.processor";
import { processReactivationMessageJob } from "@/server/queue/processors/reactivation-message.processor";

async function handleJob(job: Job<QueueJobData>) {
  switch (job.data.type) {
    case "sequence-step":
      return processSequenceStepJob(job.data);
    case "reactivation-message":
      return processReactivationMessageJob(job.data);
    default:
      console.warn("[worker] tipo de job desconhecido:", job.data);
  }
}

const worker = new Worker<QueueJobData>(MESSAGING_QUEUE_NAME, handleJob, {
  connection: createRedisConnection(),
  concurrency: 5,
});

worker.on("completed", (job) => {
  console.log(`[worker] ✔ job ${job.id} (${job.name}) concluído`);
});

worker.on("failed", (job, err) => {
  console.error(`[worker] ✘ job ${job?.id} (${job?.name}) falhou:`, err.message);
});

console.log(`🚀 Worker de filas rodando (fila "${MESSAGING_QUEUE_NAME}")... Ctrl+C pra parar.`);
