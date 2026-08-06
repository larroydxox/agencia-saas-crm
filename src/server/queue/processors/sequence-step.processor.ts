import { prisma } from "@/lib/prisma";
import { getTenantDb } from "@/server/db/tenant-db";
import { dispatchMessage } from "@/server/services/messaging.service";
import { renderTemplate } from "@/lib/template";
import { enqueueSequenceStep, type SequenceStepJobData } from "@/server/queue/jobs";

export async function processSequenceStepJob(data: SequenceStepJobData) {
  const { tenantId, enrollmentId, stepId } = data;
  const db = getTenantDb(tenantId);

  const enrollment = await db.sequenceEnrollment.findUnique({ where: { id: enrollmentId } });
  if (!enrollment || enrollment.status !== "ACTIVE") {
    console.log(`[worker] enrollment ${enrollmentId} não está mais ativo — pulando.`);
    return;
  }

  const [lead, step, tenant] = await Promise.all([
    db.lead.findUnique({ where: { id: enrollment.leadId } }),
    db.sequenceStep.findUnique({ where: { id: stepId }, include: { template: true } }),
    prisma.tenant.findUnique({ where: { id: tenantId } }),
  ]);

  if (!lead || !step) return;

  const vars = { leadName: lead.name, tenantName: tenant?.name ?? "" };
  const to = step.channel === "EMAIL" ? lead.email : lead.phone;

  if (!to) {
    console.log(`[worker] lead ${lead.id} sem contato pro canal ${step.channel} — passo pulado.`);
  } else {
    await dispatchMessage(tenantId, {
      leadId: lead.id,
      channel: step.channel,
      to,
      subject: step.template.subject ? renderTemplate(step.template.subject, vars) : undefined,
      body: renderTemplate(step.template.body, vars),
    });
  }

  const nextStep = await db.sequenceStep.findFirst({
    where: { sequenceId: step.sequenceId, order: { gt: step.order } },
    orderBy: { order: "asc" },
  });

  if (nextStep) {
    await db.sequenceEnrollment.update({
      where: { id: enrollmentId },
      data: { currentStepOrder: nextStep.order },
    });
    await enqueueSequenceStep(
      { type: "sequence-step", tenantId, enrollmentId, stepId: nextStep.id },
      nextStep.delayMinutes * 60_000,
    );
  } else {
    await db.sequenceEnrollment.update({
      where: { id: enrollmentId },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
  }
}
