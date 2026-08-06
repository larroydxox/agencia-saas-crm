import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/session";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "@/lib/auth-cookies";
import { buildImpersonationToken } from "@/server/services/impersonation.service";

/**
 * POST /api/super-admin/impersonate
 * Body (form-data ou JSON): { tenantId }
 *
 * Só o SUPER_ADMIN pode chamar. Reescreve o cookie de sessão pra virar o
 * TENANT_ADMIN do tenant alvo e redireciona pro painel do tenant.
 */
export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  let tenantId: string | null = null;
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = await req.json();
    tenantId = body.tenantId ?? null;
  } else {
    const form = await req.formData();
    tenantId = (form.get("tenantId") as string | null) ?? null;
  }

  if (!tenantId) {
    return NextResponse.json({ error: "tenantId é obrigatório" }, { status: 400 });
  }

  const result = await buildImpersonationToken({
    superAdmin: { id: session.user.id, email: session.user.email, name: session.user.name },
    tenantId,
  });

  if (!result) {
    return NextResponse.json(
      { error: "Tenant não encontrado ou não tem nenhum usuário TENANT_ADMIN ativo pra impersonar." },
      { status: 404 },
    );
  }

  const response = NextResponse.redirect(new URL("/app", req.url), { status: 303 });
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: result.jwt,
    httpOnly: true,
    sameSite: "lax",
    secure: SESSION_COOKIE_NAME.startsWith("__Secure-"),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
