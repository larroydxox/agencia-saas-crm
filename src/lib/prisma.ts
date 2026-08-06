import { PrismaClient } from "@prisma/client";

// Singleton do Prisma Client "cru" (sem escopo de tenant).
// Uso permitido apenas em:
//   - rotas/painel do SUPER_ADMIN (que legitimamente veem todos os tenants)
//   - autenticação (login precisa localizar o usuário pelo email, sem tenant)
//   - jobs de sistema (filas, seed, scripts)
// Qualquer código que atenda uma requisição de um TENANT_ADMIN/TENANT_STAFF
// deve usar `getTenantDb(tenantId)` de "@/server/db/tenant-db" em vez deste
// client diretamente, para garantir isolamento por tenantId.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
