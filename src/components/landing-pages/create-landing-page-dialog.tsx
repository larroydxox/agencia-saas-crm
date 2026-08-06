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
import { createLandingPageAction } from "@/server/actions/landing-page-actions";

export function CreateLandingPageDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await createLandingPageAction(formData);
    setPending(false);
    if (result.success) {
      toast.success("Landing page criada.");
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> Nova landing page
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova landing page</DialogTitle>
          <DialogDescription>
            Cria uma página pública de captura de leads com formulário embutido.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">Título interno</Label>
            <Input id="title" name="title" required placeholder="Ex: Campanha Instagram" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="headline">Headline</Label>
            <Input id="headline" name="headline" required placeholder="Ex: Fale com a gente agora" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subheadline">Subheadline (opcional)</Label>
            <Textarea id="subheadline" name="subheadline" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ctaText">Texto do botão</Label>
              <Input id="ctaText" name="ctaText" defaultValue="Quero saber mais" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="themeColor">Cor</Label>
              <Input id="themeColor" name="themeColor" type="color" defaultValue="#4f46e5" className="h-10 p-1" />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Criar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
