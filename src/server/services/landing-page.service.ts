import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

export interface FormFieldDef {
  key: string;
  label: string;
  type: "text" | "email" | "tel" | "textarea";
  required: boolean;
}

const DEFAULT_FORM_FIELDS: FormFieldDef[] = [
  { key: "name", label: "Seu nome", type: "text", required: true },
  { key: "email", label: "Email", type: "email", required: true },
  { key: "phone", label: "WhatsApp", type: "tel", required: true },
];

export async function listLandingPages(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.landingPage.findMany({ orderBy: { createdAt: "desc" } });
}

async function ensureUniqueSlug(tenantId: string, base: string): Promise<string> {
  const db = getTenantDb(tenantId);
  const baseSlug = slugify(base) || "pagina";
  let slug = baseSlug;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await db.landingPage.findUnique({ where: { tenantId_slug: { tenantId, slug } } })) {
    n += 1;
    slug = `${baseSlug}-${n}`;
  }
  return slug;
}

export interface CreateLandingPageInput {
  title: string;
  headline: string;
  subheadline?: string;
  ctaText?: string;
  themeColor?: string;
  slug?: string;
}

export async function createLandingPage(tenantId: string, input: CreateLandingPageInput) {
  const db = getTenantDb(tenantId);
  const slug = await ensureUniqueSlug(tenantId, input.slug || input.title);
  const isFirst = (await db.landingPage.count()) === 0;

  return db.landingPage.create({
    data: {
      tenantId,
      slug,
      title: input.title,
      headline: input.headline,
      subheadline: input.subheadline,
      ctaText: input.ctaText || "Quero saber mais",
      themeColor: input.themeColor || "#4f46e5",
      formFields: DEFAULT_FORM_FIELDS,
      isDefault: isFirst,
    },
  });
}

export async function togglePublish(tenantId: string, id: string, isPublished: boolean) {
  const db = getTenantDb(tenantId);
  return db.landingPage.update({ where: { id }, data: { isPublished } });
}

export async function deleteLandingPage(tenantId: string, id: string) {
  const db = getTenantDb(tenantId);
  return db.landingPage.delete({ where: { id } });
}

// --- Acesso público (sem tenantId de sessão — vem da URL) --------------------

export async function getPublicLandingPage(tenantSlug: string, pageSlug?: string) {
  const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
  if (!tenant || tenant.status === "SUSPENDED" || tenant.status === "CANCELED") return null;

  const landingPage = pageSlug
    ? await prisma.landingPage.findFirst({
        where: { tenantId: tenant.id, slug: pageSlug, isPublished: true },
      })
    : await prisma.landingPage.findFirst({
        where: { tenantId: tenant.id, isDefault: true, isPublished: true },
      });

  if (!landingPage) return null;
  return { tenant, landingPage };
}

export async function registerLandingPageView(landingPageId: string) {
  await prisma.landingPage
    .update({ where: { id: landingPageId }, data: { viewsCount: { increment: 1 } } })
    .catch(() => undefined);
}
