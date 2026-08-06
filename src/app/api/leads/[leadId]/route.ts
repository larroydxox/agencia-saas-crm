import { NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/session";
import { getLeadDetail } from "@/server/services/lead.service";

/** GET /api/leads/[leadId] — usado pelo dialog de detalhe do lead no Kanban. */
export async function GET(_req: Request, { params }: { params: { leadId: string } }) {
  const session = await getCurrentSession();
  if (!session?.user.tenantId) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const lead = await getLeadDetail(session.user.tenantId, params.leadId);
  if (!lead) {
    return NextResponse.json({ error: "Lead não encontrado" }, { status: 404 });
  }

  return NextResponse.json(lead);
}
