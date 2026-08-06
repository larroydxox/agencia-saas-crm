import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/session";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "@/lib/auth-cookies";
import { buildStopImpersonationToken } from "@/server/services/impersonation.service";

/** POST /api/super-admin/impersonate/stop — volta a ser o super admin original. */
export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session?.user.impersonatorId) {
    return NextResponse.redirect(new URL("/admin", req.url), { status: 303 });
  }

  const jwt = await buildStopImpersonationToken({
    impersonatorId: session.user.impersonatorId,
    tenantId: session.user.tenantId,
  });

  if (!jwt) {
    return NextResponse.json({ error: "Não foi possível encerrar a impersonation." }, { status: 400 });
  }

  const response = NextResponse.redirect(new URL("/admin/tenants", req.url), { status: 303 });
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: jwt,
    httpOnly: true,
    sameSite: "lax",
    secure: SESSION_COOKIE_NAME.startsWith("__Secure-"),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
