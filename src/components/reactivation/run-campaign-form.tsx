"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Users, Rocket } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  previewInactiveLeadsAction,
  runReactivationCampaignAction,
} from "@/server/actions/reactivation-actions";

interface TemplateOption {
  id: string;
  name: string;
  channel: string;
}

export function RunCampaignForm({ templates }: { templates: TemplateOption[] }) {
  const router = useRouter();
  const [days, setDays] = React.useState(30);
  const [channel, setChannel] = React.useState("EMAIL");
  const [previewCount, setPreviewCount] = React.useState<number | null>(null);
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  const templatesForChannel = templates.filter((t) => t.channel === channel);

  const loadPreview = React.useCallback(async (d: number) => {
    setPreviewLoading(true);
    const result = await previewInactiveLeadsAction(d);
    setPreviewLoading(false);
    if (result.success && result.data) setPreviewCount(result.data.count);
  }, []);

  React.useEffect(() => {
    void loadPreview(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await runReactivationCampaignAction(formData);
    setPending(false);
    if (result.success) {
      toast.success("Campanha disparada! As mensagens vão sendo enviadas em segundo plano.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Nova campanha de reativação</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Nome da campanha</Label>
            <Input id="name" name="name" required placeholder="Ex: Reativação Agosto" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="inactiveDaysThreshold">Inativo há mais de (dias)</Label>
              <Input
                id="inactiveDaysThreshold"
                name="inactiveDaysThreshold"
                type="number"
                min={1}
                value={days}
                onChange={(e) => {
                  const v = Number(e.target.value) || 0;
                  setDays(v);
                  void loadPreview(v);
                }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="channel">Canal</Label>
              <Select name="channel" value={channel} onValueChange={setChannel}>
                <SelectTrigger id="channel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="SMS">SMS</SelectItem>
                  <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            {previewLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <span>
                <strong>{previewCount ?? "—"}</strong> leads inativos serão alcançados
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="templateId">Modelo de mensagem</Label>
            <Select name="templateId" required>
              <SelectTrigger id="templateId">
                <SelectValue
                  placeholder={
                    templatesForChannel.length === 0
                      ? "Crie um modelo pra esse canal em Automações"
                      : "Escolha..."
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {templatesForChannel.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" disabled={pending || templatesForChannel.length === 0} className="self-end">
            {pending && <Loader2 className="animate-spin" />}
            <Rocket className="h-4 w-4" /> Disparar campanha
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
