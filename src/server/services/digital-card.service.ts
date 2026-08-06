import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

export async function listDigitalCards(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.digitalCard.findMany({ orderBy: { createdAt: "desc" } });
}

async function ensureUniqueSlug(tenantId: string, base: string): Promise<string> {
  const db = getTenantDb(tenantId);
  const baseSlug = slugify(base) || "perfil";
  let slug = baseSlug;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await db.digitalCard.findUnique({ where: { tenantId_slug: { tenantId, slug } } })) {
    n += 1;
    slug = `${baseSlug}-${n}`;
  }
  return slug;
}

export interface CreateDigitalCardInput {
  fullName: string;
  jobTitle?: string;
  bio?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  instagram?: string;
  themeColor?: string;
}

export async function createDigitalCard(tenantId: string, input: CreateDigitalCardInput) {
  const db = getTenantDb(tenantId);
  const slug = await ensureUniqueSlug(tenantId, input.fullName);

  return db.digitalCard.create({
    data: {
      tenantId,
      slug,
      fullName: input.fullName,
      jobTitle: input.jobTitle,
      bio: input.bio,
      phone: input.phone,
      whatsapp: input.whatsapp,
      email: input.email,
      website: input.website,
      themeColor: input.themeColor || "#4f46e5",
      socialLinks: input.instagram ? { instagram: input.instagram } : {},
    },
  });
}

export async function toggleDigitalCardActive(tenantId: string, id: string, isActive: boolean) {
  const db = getTenantDb(tenantId);
  return db.digitalCard.update({ where: { id }, data: { isActive } });
}

export async function deleteDigitalCard(tenantId: string, id: string) {
  const db = getTenantDb(tenantId);
  return db.digitalCard.delete({ where: { id } });
}

// --- Acesso público -----------------------------------------------------------

export async function getPublicDigitalCard(tenantSlug: string, cardSlug: string) {
  const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
  if (!tenant) return null;

  const card = await prisma.digitalCard.findFirst({
    where: { tenantId: tenant.id, slug: cardSlug, isActive: true },
  });
  if (!card) return null;

  return { tenant, card };
}

export async function registerCardView(cardId: string) {
  await prisma.digitalCard
    .update({ where: { id: cardId }, data: { viewsCount: { increment: 1 } } })
    .catch(() => undefined);
}
