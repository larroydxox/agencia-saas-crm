import { prisma } from "@/lib/prisma";

/**
 * "Row Level Security lógica" — isolamento multi-tenant aplicado na camada
 * do Prisma Client via Client Extension.
 *
 * Em vez de confiar que cada desenvolvedor lembre de adicionar
 * `where: { tenantId }` em toda query manualmente (um erro aqui vaza dados
 * de um cliente pro outro), TODO acesso a dados de um tenant nas rotas de
 * TENANT_ADMIN/TENANT_STAFF deve passar por `getTenantDb(tenantId)`, que:
 *   - injeta automaticamente `tenantId` em todo `where` de leitura/escrita
 *   - força `tenantId` em todo `create`/`createMany`
 *   - faz `update`/`delete`/`upsert`/`findUnique` só enxergarem registros
 *     do próprio tenant (usa o recurso "extended where unique fields" do
 *     Prisma — GA desde a 4.16 — que permite combinar um campo único, ex.
 *     `id`, com filtros extra, ex. `tenantId`, no mesmo `where`)
 *
 * Se o `id` pedido pertencer a outro tenant, a query simplesmente não
 * encontra nada (comportamento idêntico a "não existe"), em vez de vazar
 * o registro de outro cliente.
 *
 * Rotas do SUPER_ADMIN, que legitimamente enxergam todos os tenants, devem
 * usar o `prisma` cru de "@/lib/prisma" diretamente.
 */

// Modelos que possuem coluna tenantId e portanto devem ser escopados.
// (Tenant e Plan ficam de fora: são o próprio catálogo global do super admin.)
const TENANT_SCOPED_MODELS = new Set<string>([
  "User",
  "LoginEvent",
  "AuditLog",
  "CustomFieldDefinition",
  "LandingPage",
  "Lead",
  "LeadActivity",
  "Review",
  "InternalAlert",
  "MessageTemplate",
  "FollowUpSequence",
  "SequenceStep",
  "SequenceEnrollment",
  "ReactivationCampaign",
  "MessageLog",
  "Conversation",
  "DigitalCard",
  "SeoProgressEntry",
  "KeywordResearchResult",
  "TenantIntegrationSetting",
  "VoiceCallLog",
  "Invoice",
]);

const WHERE_MERGE_OPS = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "aggregate",
  "groupBy",
  "updateMany",
  "deleteMany",
  "delete",
  "update",
]);

export type TenantDb = ReturnType<typeof buildTenantClient>;

function buildTenantClient(tenantId: string) {
  return prisma.$extends({
    name: `tenant-scope`,
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!TENANT_SCOPED_MODELS.has(model)) {
            return query(args);
          }

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const a: any = args ?? {};

          if (WHERE_MERGE_OPS.has(operation)) {
            a.where = { ...(a.where ?? {}), tenantId };
          } else if (operation === "create") {
            a.data = { ...(a.data ?? {}), tenantId };
          } else if (operation === "createMany") {
            const rows = Array.isArray(a.data) ? a.data : [a.data];
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            a.data = rows.map((row: any) => ({ ...row, tenantId }));
          } else if (operation === "upsert") {
            a.where = { ...(a.where ?? {}), tenantId };
            a.create = { ...(a.create ?? {}), tenantId };
          }

          return query(a);
        },
      },
    },
  });
}

/**
 * Retorna um Prisma Client escopado para um tenant específico.
 * Lançar erro cedo se tenantId vier vazio evita o pior cenário (uma query
 * "sem filtro" silenciosamente devolvendo dados de todo mundo).
 */
export function getTenantDb(tenantId: string) {
  if (!tenantId) {
    throw new Error(
      "getTenantDb() chamado sem tenantId — isso pode vazar dados entre tenants. " +
        "Toda rota de TENANT_ADMIN/TENANT_STAFF precisa de uma sessão com tenantId.",
    );
  }
  return buildTenantClient(tenantId);
}
