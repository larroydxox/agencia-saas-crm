import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";
import type { CustomFieldType } from "@prisma/client";

export async function listCustomFields(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.customFieldDefinition.findMany({ orderBy: { order: "asc" } });
}

export interface CreateCustomFieldInput {
  key: string;
  label: string;
  fieldType: CustomFieldType;
  options?: string[];
  isRequired?: boolean;
}

export async function createCustomField(tenantId: string, input: CreateCustomFieldInput) {
  const db = getTenantDb(tenantId);
  const count = await db.customFieldDefinition.count();
  return db.customFieldDefinition.create({
    data: {
      tenantId,
      key: input.key,
      label: input.label,
      fieldType: input.fieldType,
      options: input.options,
      isRequired: input.isRequired ?? false,
      order: count,
    },
  });
}

export async function deleteCustomField(tenantId: string, id: string) {
  const db = getTenantDb(tenantId);
  return db.customFieldDefinition.delete({ where: { id } });
}
