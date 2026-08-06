"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ListChecks, Plus, Trash2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addSequenceStepAction, removeSequenceStepAction } from "@/server/actions/automation-actions";

const CHANNEL_LABELS: Record<string, string> = { EMAIL: "Email", SMS: "SMS", WHATSAPP: "WhatsApp" };

interface StepView {
  id: string;
  order: number;
  delayMinutes: number;
  channel: string;
  template: { id: string; name: string };
}

interface TemplateOption {
  id: string;
  name: string;
  channel: string;
}

export function SequenceStepsDialog({
  sequenceId,
  sequenceName,
  steps,
  templates,
}: {
  sequenceId: string;
  sequenceName: string;
  steps: StepView[];
  templates: TemplateOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [channel, setChannel] = React.useState("EMAIL");
  const [pending, setPending] = React.useState(false);

  const templatesForChannel = templates.filter((t) => t.channel === channel);

  async function handleAdd(formData: FormData) {
    setPending(true);
    const result = await addSequenceStepAction(sequenceId, formData);
    setPending(false);
    if (result.success) {
      toast.success("Passo adicionado.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleRemove(stepId: string) {
    const result = await removeSequenceStepAction(stepId);
    if (result.success) {
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <ListChecks className="mr-1.5 h-3.5 w-3.5" /> Passos ({steps.length})
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Passos — {sequenceName}</DialogTitle>
          <DialogDescription>
            Cada passo dispara na ordem, respeitando o atraso configurado a partir do gatilho.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          {steps.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum passo ainda — adicione o primeiro abaixo.</p>
          )}
          {steps.map((step) => (
            <div
              key={step.id}
              className="flex items-center justify-between rounded-md border border-border p-2.5 text-sm"
            >
              <div className="flex items-center gap-2">
                <Badge variant="outline">{step.order}</Badge>
                <span>{CHANNEL_LABELS[step.channel] ?? step.channel}</span>
                <span className="text-muted-foreground">· {step.template.name}</span>
                <span className="text-xs text-muted-foreground">
                  · {step.delayMinutes === 0 ? "imediato" : `${step.delayMinutes} min depois`}
                </span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => handleRemove(step.id)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>

        <form action={handleAdd} className="flex flex-col gap-3 border-t border-border pt-4">
          <p className="text-sm font-medium">Adicionar passo</p>
          <div className="grid grid-cols-2 gap-3">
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
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="delayMinutes">Atraso (minutos)</Label>
              <Input id="delayMinutes" name="delayMinutes" type="number" min={0} defaultValue={0} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="templateId">Modelo de mensagem</Label>
            <Select name="templateId" required>
              <SelectTrigger id="templateId">
                <SelectValue
                  placeholder={
                    templatesForChannel.length === 0 ? "Nenhum modelo pra esse canal ainda" : "Escolha..."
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
            <Plus className="h-4 w-4" /> Adicionar
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
