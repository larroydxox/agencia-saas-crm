import "server-only";

import { getServerSession, type Session } from "next-auth";
import { redirect } from "next/navigation";

import { authOptions } from "@/lib/auth";

/** Sessão atual (ou null) — para uso em Server Components / Route Handlers / Server Actions. */
export async function getCurrentSession(): Promise<Session | null> {
  return getServerSession(authOptions);
}

/** Garante que o usuário atual é SUPER_ADMIN; caso contrário redireciona pro login do admin. */
export async function requireSuperAdmin(): Promise<Session> {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "SUPER_ADMIN") {
    redirect("/admin/login");
  }
  return session;
}

/**
 * Garante que o usuário atual pertence a um tenant (TENANT_ADMIN ou
 * TENANT_STAFF, incluindo um SUPER_ADMIN impersonando). Retorna a sessão já
 * com `tenantId` garantidamente presente.
 */
export async function requireTenantUser(): Promise<
  Session & { user: Session["user"] & { tenantId: string } }
> {
  const session = await getCurrentSession();
  if (!session || !session.user.tenantId) {
    redirect("/login");
  }
  if (session.user.role !== "TENANT_ADMIN" && session.user.role !== "TENANT_STAFF") {
    redirect("/login");
  }
  return session as Session & { user: Session["user"] & { tenantId: string } };
}

/** Igual a requireTenantUser, mas exige o papel TENANT_ADMIN especificamente. */
export async function requireTenantAdmin(): Promise<
  Session & { user: Session["user"] & { tenantId: string } }
> {
  const session = await requireTenantUser();
  if (session.user.role !== "TENANT_ADMIN") {
    redirect("/app");
  }
  return session;
}

export function isImpersonating(session: Session | null): boolean {
  return Boolean(session?.user?.impersonatorId);
}
