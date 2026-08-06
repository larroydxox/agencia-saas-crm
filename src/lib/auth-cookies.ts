/**
 * Nome do cookie de sessão do NextAuth v4 (estratégia JWT). Precisamos saber
 * esse nome fora do fluxo padrão do NextAuth para a feature de Impersonation
 * (Módulo 1), que reescreve o cookie de sessão manualmente para "logar como"
 * um tenant. Segue a mesma lógica que o próprio NextAuth usa internamente.
 */
const useSecureCookies = (process.env.NEXTAUTH_URL ?? "").startsWith("https://");

export const SESSION_COOKIE_NAME = useSecureCookies
  ? "__Secure-next-auth.session-token"
  : "next-auth.session-token";

export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 dias
