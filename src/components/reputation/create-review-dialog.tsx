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
import { createReviewAction } from "@/server/actions/review-actions";

export function CreateReviewDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await createReviewAction(formData);
    setPending(false);
    if (result.success) {
      toast.success("Avaliação registrada.");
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
          <Plus /> Registrar avaliação
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar avaliação</DialogTitle>
          <DialogDescription>
            Cadastro manual. Nota ≥ 4 pede review público; nota ≤ 3 cria um alerta interno pra você
            resolver antes que vire uma avaliação ruim publicada.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="customerName">Nome do cliente</Label>
            <Input id="customerName" name="customerName" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="customerContact">Contato (opcional)</Label>
            <Input id="customerContact" name="customerContact" placeholder="email ou telefone" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rating">Nota</Label>
            <Select name="rating" defaultValue="5" required>
              <SelectTrigger id="rating">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[5, 4, 3, 2, 1].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {"⭐".repeat(n)} ({n})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="comment">Comentário (opcional)</Label>
            <Textarea id="comment" name="comment" rows={3} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Registrar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
