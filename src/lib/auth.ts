import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { SESSION_MAX_AGE_SECONDS } from "@/lib/auth-cookies";

/**
 * Autenticação multi-tenant com NextAuth v4 + estratégia JWT.
 *
 * Um único provider Credentials atende os dois portais (super admin e
 * tenant); o campo extra `portal` (enviado pelo formulário de login) evita
 * que um usuário de tenant faça login pela tela do super admin e vice-versa.
 * O isolamento real de rotas, porém, é garantido pelo middleware + guards de
 * servidor (src/lib/session.ts), não apenas por essa checagem de UX.
 */
export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Credenciais",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" },
        portal: { label: "Portal", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({
          where: { email },
          include: { tenant: true },
        });

        if (!user || !user.isActive) {
          return null;
        }

        const passwordOk = await verifyPassword(credentials.password, user.passwordHash);
        if (!passwordOk) {
          return null;
        }

        const portal = credentials.portal === "admin" ? "admin" : "tenant";
        if (portal === "admin" && user.role !== "SUPER_ADMIN") {
          return null;
        }
        if (portal === "tenant" && user.role === "SUPER_ADMIN") {
          return null;
        }

        if (user.tenant?.status === "SUSPENDED") {
          throw new Error("SUSPENDED_TENANT");
        }
        if (user.tenant?.status === "CANCELED") {
          throw new Error("CANCELED_TENANT");
        }

        // Não bloqueia o login por causa de telemetria — falhas aqui são ignoradas.
        void prisma.user
          .update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
          .catch(() => undefined);
        void prisma.loginEvent
          .create({ data: { userId: user.id, tenantId: user.tenantId } })
          .catch(() => undefined);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          tenantId: user.tenantId,
          tenantSlug: user.tenant?.slug ?? null,
          avatarUrl: user.avatarUrl,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.tenantId = user.tenantId;
        token.tenantSlug = user.tenantSlug;
        token.avatarUrl = user.avatarUrl;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.tenantId = token.tenantId;
      session.user.tenantSlug = token.tenantSlug;
      session.user.avatarUrl = token.avatarUrl;
      session.user.impersonatorId = token.impersonatorId;
      session.user.impersonatorEmail = token.impersonatorEmail;
      session.user.impersonatorName = token.impersonatorName;
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
