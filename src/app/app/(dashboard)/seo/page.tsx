import { FileText, Link2, Building2, Search as SearchIcon, MoreHorizontal, CheckCircle2 } from "lucide-react";

import { requireTenantUser } from "@/lib/session";
import { listSeoProgress } from "@/server/services/seo-progress.service";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KeywordResearchTool } from "@/components/seo/keyword-research-tool";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TYPE_CONFIG: Record<string, { label: string; icon: typeof FileText }> = {
  BLOG_POST: { label: "Artigo de blog", icon: FileText },
  BACKLINK: { label: "Backlink", icon: Link2 },
  DIRECTORY_LISTING: { label: "Diretório", icon: Building2 },
  ON_PAGE_SEO: { label: "SEO on-page", icon: SearchIcon },
  KEYWORD_OPTIMIZATION: { label: "Otimização de palavra-chave", icon: SearchIcon },
  OTHER: { label: "Outro", icon: MoreHorizontal },
};

const STATUS_VARIANT: Record<string, "secondary" | "warning" | "success"> = {
  PLANNED: "secondary",
  IN_PROGRESS: "warning",
  DONE: "success",
};

const STATUS_LABEL: Record<string, string> = {
  PLANNED: "Planejado",
  IN_PROGRESS: "Em andamento",
  DONE: "Concluído",
};

export default async function SeoPage() {
  const session = await requireTenantUser();
  const entries = await listSeoProgress(session.user.tenantId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">SEO</h1>
        <p className="text-sm text-muted-foreground">
          Progresso do trabalho de SEO feito pela sua agência + ferramenta de pesquisa de
          palavras-chave.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Progresso registrado pela agência</CardTitle>
          <CardDescription>
            SEO de verdade (blog, backlinks, diretórios) é trabalho contínuo feito manualmente pela
            sua agência — aqui você acompanha o que já foi entregue.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col divide-y divide-border p-0">
          {entries.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Nada registrado ainda. Assim que sua agência começar o trabalho, aparece aqui.
            </p>
          )}
          {entries.map((entry) => {
            const config = TYPE_CONFIG[entry.type] ?? TYPE_CONFIG.OTHER;
            const Icon = config.icon;
            return (
              <div key={entry.id} className="flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{entry.title}</p>
                    {entry.description && (
                      <p className="text-sm text-muted-foreground">{entry.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {config.label} ·{" "}
                      {entry.status === "DONE" && entry.completedAt
                        ? `concluído em ${formatDate(entry.completedAt)}`
                        : `criado em ${formatDate(entry.createdAt)}`}
                    </p>
                  </div>
                </div>
                <Badge variant={STATUS_VARIANT[entry.status]} className="shrink-0">
                  {entry.status === "DONE" && <CheckCircle2 className="mr-1 h-3 w-3" />}
                  {STATUS_LABEL[entry.status]}
                </Badge>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pesquisa de palavras-chave</CardTitle>
          <CardDescription>Descubra oportunidades de busca pro seu negócio.</CardDescription>
        </CardHeader>
        <CardContent>
          <KeywordResearchTool />
        </CardContent>
      </Card>
    </div>
  );
}
