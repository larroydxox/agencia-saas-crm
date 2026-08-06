import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";

export interface GoogleBusinessManualData {
  profileUrl?: string;
  publicReviewUrl?: string;
  manualRating?: number;
  manualReviewCount?: number;
  notes?: string;
}

/**
 * Google Meu Negócio / Google Business Profile — Módulo 3.
 *
 * TODO-INTEGRATION: a Business Profile API do Google exige um app OAuth
 * aprovado manualmente pelo Google (formulário de acesso + revisão, pode
 * levar dias/semanas — https://developers.google.com/my-business/content/prereqs).
 * Enquanto isso não sai:
 *   1. Crie um projeto no Google Cloud Console e ative a "Google Business
 *      Profile API".
 *   2. Configure OAuth consent screen + credenciais (Client ID/Secret).
 *   3. Preencha GOOGLE_BUSINESS_CLIENT_ID/SECRET no .env.
 *   4. Depois de aprovado, implemente GoogleBusinessProvider (ver
 *      src/server/adapters/google-business/types.ts) e troque as chamadas
 *      abaixo por sincronização automática de reviews.
 * Custo: a API em si é gratuita; o custo é o tempo de aprovação.
 *
 * Até lá, o dono do negócio cola manualmente o link do perfil/review — é
 * esse link que o roteamento de feedback usa pra pedir reviews públicas
 * (ver src/server/services/review.service.ts).
 */
export async function getGoogleBusinessSettings(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.tenantIntegrationSetting.findUnique({
    where: { tenantId_provider: { tenantId, provider: "GOOGLE_BUSINESS" } },
  });
}

export async function saveManualGoogleBusinessData(tenantId: string, data: GoogleBusinessManualData) {
  const db = getTenantDb(tenantId);
  return db.tenantIntegrationSetting.upsert({
    where: { tenantId_provider: { tenantId, provider: "GOOGLE_BUSINESS" } },
    update: {
      status: data.profileUrl ? "CONFIGURED" : "NOT_CONFIGURED",
      configJson: data as never,
      connectedAt: data.profileUrl ? new Date() : null,
    },
    create: {
      tenantId,
      provider: "GOOGLE_BUSINESS",
      status: data.profileUrl ? "CONFIGURED" : "NOT_CONFIGURED",
      configJson: data as never,
      connectedAt: data.profileUrl ? new Date() : null,
    },
  });
}
