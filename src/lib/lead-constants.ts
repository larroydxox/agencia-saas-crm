import type { LeadStage } from "@prisma/client";

/**
 * Constantes do pipeline de leads compartilhadas entre client e server.
 * Fica fora de src/server/services (marcado "server-only") porque
 * componentes client (o Kanban) também precisam iterar os estágios/labels.
 */
export const STAGE_ORDER: LeadStage[] = ["NEW", "CONTACTED", "QUALIFIED", "WON", "LOST"];

export const STAGE_LABELS: Record<LeadStage, string> = {
  NEW: "Novo",
  CONTACTED: "Contatado",
  QUALIFIED: "Qualificado",
  WON: "Fechado",
  LOST: "Perdido",
};
