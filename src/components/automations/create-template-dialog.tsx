"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createTemplateAction } from "@/server/actions/automation-actions";

export function CreateTemplateDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [channel, setChannel] = React.useState("EMAIL");
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await createTemplateAction(formData);
    setPending(false);
    if (result.success) {
      toast.success("Modelo criado.");
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus /> Novo modelo
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo modelo de mensagem</DialogTitle>
          <DialogDescription>
            Use <code>{"{{leadName}}"}</code> e <code>{"{{tenantName}}"}</code> — são substituídos
            automaticamente no envio.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Nome interno</Label>
              <Input id="name" name="name" required placeholder="Ex: Boas-vindas" />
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
          {channel === "EMAIL" && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="subject">Assunto</Label>
              <Input id="subject" name="subject" placeholder="Ex: Obrigado pelo contato, {{leadName}}!" />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="body">Mensagem</Label>
            <Textarea id="body" name="body" required rows={4} placeholder="Olá {{leadName}}, ..." />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Criar modelo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
