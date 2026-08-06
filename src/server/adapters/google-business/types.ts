/**
 * Interface do que um adapter real do Google Business Profile precisaria
 * implementar. Hoje só existe o modo manual (ver
 * src/server/services/google-business.service.ts) — nenhuma classe abaixo
 * está implementada ainda porque depende de OAuth aprovado pelo Google.
 */
export interface GoogleBusinessReview {
  reviewerName: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface GoogleBusinessProvider {
  /** Troca o "code" do OAuth callback por tokens de acesso/refresh. */
  exchangeAuthCode(code: string): Promise<{ accessToken: string; refreshToken: string }>;
  /** Lista as reviews mais recentes do perfil conectado. */
  fetchRecentReviews(accessToken: string, locationId: string): Promise<GoogleBusinessReview[]>;
}
