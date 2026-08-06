"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { resolveAlertAction } from "@/server/actions/review-actions";

export function ResolveAlertButton({ alertId }: { alertId: string }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [note, setNote] = React.useState("");
  const [pending, setPending] = React.useState(false);

  async function handleResolve() {
    setPending(true);
    const result = await resolveAlertAction(alertId, note);
    setPending(false);
    if (result.success) {
      toast.success("Alerta resolvido.");
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Resolver
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resolver alerta</DialogTitle>
          <DialogDescription>
            Registre o que foi feito pra reverter a insatisfação do cliente.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="note">O que foi feito (opcional)</Label>
          <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
        </div>
        <DialogFooter>
          <Button onClick={handleResolve} disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            Marcar como resolvido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
