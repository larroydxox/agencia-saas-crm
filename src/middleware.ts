import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Primeira linha de defesa das rotas privadas (roda no Edge, antes de
 * qualquer render). A checagem "de verdade" — pegar tenantId da sessão e
 * usar getTenantDb() — acontece nos Server Components/Actions (ver
 * src/lib/session.ts), mas isso aqui evita renderizar qualquer HTML privado
 * pra quem não devia nem ver a tela de loading.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminRoute = pathname.startsWith("/admin") && !pathname.startsWith("/admin/login");
  const isAppRoute = pathname.startsWith("/app");

  if (!isAdminRoute && !isAppRoute) {
    return NextResponse.next();
  }

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  if (isAdminRoute && (!token || token.role !== "SUPER_ADMIN")) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }

  if (isAppRoute && (!token || (token.role !== "TENANT_ADMIN" && token.role !== "TENANT_STAFF"))) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/app/:path*"],
};
