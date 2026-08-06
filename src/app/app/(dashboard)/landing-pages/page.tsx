import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { requireTenantUser } from "@/lib/session";
import { listLandingPages } from "@/server/services/landing-page.service";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CreateLandingPageDialog } from "@/components/landing-pages/create-landing-page-dialog";
import { LandingPageRowActions } from "@/components/landing-pages/landing-page-row-actions";

export const dynamic = "force-dynamic";

export default async function LandingPagesPage() {
  const session = await requireTenantUser();
  const [pages, tenant] = await Promise.all([
    listLandingPages(session.user.tenantId),
    prisma.tenant.findUnique({ where: { id: session.user.tenantId }, select: { slug: true } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Landing Pages</h1>
          <p className="text-sm text-muted-foreground">
            Páginas públicas de captura de leads — o formulário cai direto no seu CRM.
          </p>
        </div>
        <CreateLandingPageDialog />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Página</TableHead>
                <TableHead>URL pública</TableHead>
                <TableHead>Views</TableHead>
                <TableHead>Envios</TableHead>
                <TableHead>Conversão</TableHead>
                <TableHead>Publicada</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pages.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    Nenhuma landing page ainda. Crie a primeira pra começar a captar leads.
                  </TableCell>
                </TableRow>
              )}
              {pages.map((page) => {
                const publicPath = page.isDefault
                  ? `/${tenant?.slug}/lp`
                  : `/${tenant?.slug}/lp/${page.slug}`;
                const conversion =
                  page.viewsCount > 0 ? ((page.submitCount / page.viewsCount) * 100).toFixed(1) : "—";
                return (
                  <TableRow key={page.id}>
                    <TableCell>
                      <p className="font-medium">{page.title}</p>
                      {page.isDefault && (
                        <Badge variant="outline" className="mt-0.5 text-[10px]">
                          Principal
                        </Badge>
                      )}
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
                    <TableCell>{page.viewsCount}</TableCell>
                    <TableCell>{page.submitCount}</TableCell>
                    <TableCell>{conversion}{conversion !== "—" ? "%" : ""}</TableCell>
                    <TableCell>
                      <LandingPageRowActions
                        id={page.id}
                        title={page.title}
                        isPublished={page.isPublished}
                      />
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
