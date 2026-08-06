import "server-only";

import type { SeoEntryStatus, SeoEntryType } from "@prisma/client";
import { getTenantDb } from "@/server/db/tenant-db";

/** Visão do tenant — só leitura. Quem registra é a agência (super admin). */
export async function listSeoProgress(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.seoProgressEntry.findMany({ orderBy: { createdAt: "desc" } });
}

export interface CreateSeoEntryInput {
  type: SeoEntryType;
  title: string;
  description?: string;
  url?: string;
  status?: SeoEntryStatus;
}

/** Usado pelo painel do Super Admin — registra manualmente o progresso do trabalho de SEO. */
export async function createSeoProgressEntry(
  tenantId: string,
  input: CreateSeoEntryInput,
  createdById?: string,
) {
  const db = getTenantDb(tenantId);
  return db.seoProgressEntry.create({
    data: {
      tenantId,
      type: input.type,
      title: input.title,
      description: input.description,
      url: input.url,
      status: input.status ?? "PLANNED",
      createdById,
      completedAt: input.status === "DONE" ? new Date() : null,
    },
  });
}

export async function updateSeoProgressStatus(tenantId: string, id: string, status: SeoEntryStatus) {
  const db = getTenantDb(tenantId);
  return db.seoProgressEntry.update({
    where: { id },
    data: { status, completedAt: status === "DONE" ? new Date() : null },
  });
}

export async function deleteSeoProgressEntry(tenantId: string, id: string) {
  const db = getTenantDb(tenantId);
  return db.seoProgressEntry.delete({ where: { id } });
}
