import Link from "next/link";
import { ExternalLink, Eye } from "lucide-react";

import { requireTenantUser } from "@/lib/session";
import { listDigitalCards } from "@/server/services/digital-card.service";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreateDigitalCardDialog } from "@/components/digital-cards/create-card-dialog";
import { CardRowActions } from "@/components/digital-cards/card-row-actions";

export const dynamic = "force-dynamic";

export default async function DigitalCardsPage() {
  const session = await requireTenantUser();
  const [cards, tenant] = await Promise.all([
    listDigitalCards(session.user.tenantId),
    prisma.tenant.findUnique({ where: { id: session.user.tenantId }, select: { slug: true } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cartões digitais / NFC</h1>
          <p className="text-sm text-muted-foreground">
            Cada cartão vira uma página de perfil pública. Uma pulseira ou etiqueta NFC pode
            apontar direto pra essa URL.
          </p>
        </div>
        <CreateDigitalCardDialog />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>URL pública</TableHead>
                <TableHead>Visualizações</TableHead>
                <TableHead>Ativo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cards.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                    Nenhum cartão ainda.
                  </TableCell>
                </TableRow>
              )}
              {cards.map((card) => {
                const publicPath = `/${tenant?.slug}/card/${card.slug}`;
                return (
                  <TableRow key={card.id}>
                    <TableCell>
                      <p className="font-medium">{card.fullName}</p>
                      {card.jobTitle && <p className="text-xs text-muted-foreground">{card.jobTitle}</p>}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={publicPath}
                        target="_blank"
                        className="flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        {publicPath} <ExternalLink className="h-3 w-3" />
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5 text-sm">
                        <Eye className="h-3.5 w-3.5 text-muted-foreground" /> {card.viewsCount}
                      </span>
                    </TableCell>
                    <TableCell>
                      <CardRowActions id={card.id} isActive={card.isActive} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
