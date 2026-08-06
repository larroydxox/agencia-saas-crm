import Link from "next/link";
import { Star, AlertTriangle, TrendingUp, ExternalLink } from "lucide-react";

import { requireTenantUser } from "@/lib/session";
import { listReviews, listAlerts, getReputationSummary } from "@/server/services/review.service";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/reputation/star-rating";
import { CreateReviewDialog } from "@/components/reputation/create-review-dialog";
import { ResolveAlertButton } from "@/components/reputation/resolve-alert-button";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ReputationPage() {
  const session = await requireTenantUser();
  const [reviews, alerts, summary] = await Promise.all([
    listReviews(session.user.tenantId),
    listAlerts(session.user.tenantId),
    getReputationSummary(session.user.tenantId),
  ]);

  const openAlerts = alerts.filter((a) => a.status === "OPEN");
  const resolvedAlerts = alerts.filter((a) => a.status === "RESOLVED");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reputação</h1>
          <p className="text-sm text-muted-foreground">
            Avaliações de clientes e roteamento automático de feedback.
          </p>
        </div>
        <CreateReviewDialog />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Nota média"
          value={summary.averageRating.toFixed(1)}
          icon={TrendingUp}
          hint={`${summary.total} avaliações`}
        />
        <StatCard label="Avaliações totais" value={summary.total} icon={Star} />
        <StatCard
          label="Alertas abertos"
          value={summary.openAlerts}
          icon={AlertTriangle}
          accent={summary.openAlerts > 0 ? "warning" : "default"}
        />
      </div>

      <Card className="bg-muted/40">
        <CardContent className="flex items-start gap-3 p-4 text-sm text-muted-foreground">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Roteamento automático:</strong> nota ≥ 4 pede um review público (link do Google
            configurado em <Link href="/app/integrations" className="underline">Integrações</Link>);
            nota ≤ 3 cria um alerta interno abaixo pra você resolver antes que vire uma avaliação
            ruim publicada.
          </span>
        </CardContent>
      </Card>

      <Tabs defaultValue="alerts">
        <TabsList>
          <TabsTrigger value="alerts">Alertas internos ({openAlerts.length})</TabsTrigger>
          <TabsTrigger value="reviews">Todas as avaliações ({reviews.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="flex flex-col gap-3">
          {openAlerts.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Nenhum alerta aberto. 🎉
              </CardContent>
            </Card>
          )}
          {openAlerts.map((alert) => (
            <Card key={alert.id}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{alert.review.customerName}</p>
                    <StarRating rating={alert.review.rating} />
                  </div>
                  {alert.review.comment && (
                    <p className="text-sm text-muted-foreground">&ldquo;{alert.review.comment}&rdquo;</p>
                  )}
                  <p className="text-xs text-muted-foreground">{formatDateTime(alert.createdAt)}</p>
                </div>
                <ResolveAlertButton alertId={alert.id} />
              </CardContent>
            </Card>
          ))}

          {resolvedAlerts.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium text-muted-foreground">
                Resolvidos ({resolvedAlerts.length})
              </p>
              <div className="flex flex-col gap-2">
                {resolvedAlerts.map((alert) => (
                  <Card key={alert.id} className="opacity-70">
                    <CardContent className="flex items-center justify-between p-3 text-sm">
                      <span>
                        {alert.review.customerName} · resolvido por {alert.resolvedBy?.name ?? "—"}
                      </span>
                      <Badge variant="secondary">Resolvido</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="reviews">
          <Card>
            <CardContent className="flex flex-col divide-y divide-border p-0">
              {reviews.length === 0 && (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  Nenhuma avaliação registrada ainda.
                </p>
              )}
              {reviews.map((review) => (
                <div key={review.id} className="flex items-start justify-between gap-4 p-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{review.customerName}</p>
                      <StarRating rating={review.rating} />
                    </div>
                    {review.comment && (
                      <p className="text-sm text-muted-foreground">&ldquo;{review.comment}&rdquo;</p>
                    )}
                    <p className="text-xs text-muted-foreground">{formatDateTime(review.createdAt)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {review.routing === "PUBLIC_REQUESTED" ? (
                      review.publicReviewUrl ? (
                        <Link
                          href={review.publicReviewUrl}
                          target="_blank"
                          className="flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          Link enviado <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          Review público pendente (configure o link do Google)
                        </Badge>
                      )
                    ) : (
                      <Badge variant={review.internalAlert?.status === "OPEN" ? "warning" : "secondary"}>
                        {review.internalAlert?.status === "OPEN" ? "Alerta aberto" : "Alerta resolvido"}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
