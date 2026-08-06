import { UserRole } from "@prisma/client";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    id: string;
    role: UserRole;
    tenantId: string | null;
    tenantSlug: string | null;
    avatarUrl: string | null;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: UserRole;
      tenantId: string | null;
      tenantSlug: string | null;
      avatarUrl: string | null;
      /** Presente quando um SUPER_ADMIN está "logado como" este tenant. */
      impersonatorId?: string;
      impersonatorEmail?: string;
      impersonatorName?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: UserRole;
    tenantId: string | null;
    tenantSlug: string | null;
    avatarUrl: string | null;
    impersonatorId?: string;
    impersonatorEmail?: string;
    impersonatorName?: string;
  }
}
