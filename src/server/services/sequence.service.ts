import "server-only";

import type { MessageChannel, SequenceTrigger } from "@prisma/client";

import { getTenantDb } from "@/server/db/tenant-db";
import { enqueueSequenceStep } from "@/server/queue/jobs";

export async function listSequences(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.followUpSequence.findMany({
    include: {
      steps: { orderBy: { order: "asc" }, include: { template: true } },
      _count: { select: { enrollments: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createSequence(tenantId: string, name: string, trigger: SequenceTrigger) {
  const db = getTenantDb(tenantId);
  return db.followUpSequence.create({ data: { tenantId, name, trigger } });
}

export async function toggleSequenceActive(tenantId: string, id: string, isActive: boolean) {
  const db = getTenantDb(tenantId);
  return db.followUpSequence.update({ where: { id }, data: { isActive } });
}

export async function deleteSequence(tenantId: string, id: string) {
  const db = getTenantDb(tenantId);
  return db.followUpSequence.delete({ where: { id } });
}

export async function addSequenceStep(
  tenantId: string,
  sequenceId: string,
  input: { channel: MessageChannel; templateId: string; delayMinutes: number },
) {
  const db = getTenantDb(tenantId);
  const lastStep = await db.sequenceStep.findFirst({
    where: { sequenceId },
    orderBy: { order: "desc" },
  });
  return db.sequenceStep.create({
    data: {
      tenantId,
      sequenceId,
      order: (lastStep?.order ?? 0) + 1,
      channel: input.channel,
      templateId: input.templateId,
      delayMinutes: input.delayMinutes,
    },
  });
}

export async function removeSequenceStep(tenantId: string, stepId: string) {
  const db = getTenantDb(tenantId);
  return db.sequenceStep.delete({ where: { id: stepId } });
}

/**
 * Chamado sempre que um lead é criado ou muda de estágio — inscreve o lead
 * em toda sequência ativa cujo gatilho combine, e agenda o primeiro passo
 * na fila (BullMQ). Se não houver Redis/worker rodando, o enrollment fica
 * registrado e só não dispara — nada quebra no resto do app.
 */
export async function enrollLeadInTriggeredSequences(
  tenantId: string,
  leadId: string,
  trigger: SequenceTrigger,
) {
  const db = getTenantDb(tenantId);
  const sequences = await db.followUpSequence.findMany({
    where: { trigger, isActive: true },
    include: { steps: { orderBy: { order: "asc" }, take: 1 } },
  });

  for (const sequence of sequences) {
    const firstStep = sequence.steps[0];
    if (!firstStep) continue;

    const alreadyEnrolled = await db.sequenceEnrollment.findFirst({
      where: { sequenceId: sequence.id, leadId, status: "ACTIVE" },
    });
    if (alreadyEnrolled) continue;

    const enrollment = await db.sequenceEnrollment.create({
      data: { tenantId, sequenceId: sequence.id, leadId, currentStepOrder: firstStep.order },
    });

    try {
      await enqueueSequenceStep(
        { type: "sequence-step", tenantId, enrollmentId: enrollment.id, stepId: firstStep.id },
        firstStep.delayMinutes * 60_000,
      );
    } catch (error) {
      // Redis pode não estar disponível em alguns ambientes de dev — não
      // deve derrubar o fluxo principal (ex: criação do lead).
      console.error("[sequence] falha ao enfileirar primeiro passo:", error);
    }
  }
}
