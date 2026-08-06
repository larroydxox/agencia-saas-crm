"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trash2, Mail, Phone } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatCurrencyBRL, formatDateTime } from "@/lib/utils";
import type { KanbanLead } from "@/components/leads/kanban-card";
import {
  addLeadNoteAction,
  assignLeadAction,
  deleteLeadAction,
} from "@/server/actions/lead-actions";
import type { getLeadDetail } from "@/server/services/lead.service";

type LeadDetail = NonNullable<Awaited<ReturnType<typeof getLeadDetail>>>;

export function LeadDetailDialog({
  lead,
  open,
  onOpenChange,
  members,
}: {
  lead: KanbanLead | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [detail, setDetail] = React.useState<LeadDetail | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [note, setNote] = React.useState("");
  const [savingNote, setSavingNote] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  React.useEffect(() => {
    if (!open || !lead) {
      setDetail(null);
      return;
    }
    setLoading(true);
    fetch(`/api/leads/${lead.id}`)
      .then((r) => r.json())
      .then((data) => setDetail(data))
      .finally(() => setLoading(false));
  }, [open, lead]);

  async function handleAddNote() {
    if (!lead || !note.trim()) return;
    setSavingNote(true);
    const result = await addLeadNoteAction(lead.id, note);
    setSavingNote(false);
    if (result.success) {
      setNote("");
      const res = await fetch(`/api/leads/${lead.id}`);
      setDetail(await res.json());
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleAssign(userId: string) {
    if (!lead) return;
    const result = await assignLeadAction(lead.id, userId === "none" ? null : userId);
    if (result.success) {
      toast.success("Responsável atualizado.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleDelete() {
    if (!lead) return;
    const result = await deleteLeadAction(lead.id);
    setDeleteOpen(false);
    if (result.success) {
      toast.success("Lead excluído.");
      onOpenChange(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  if (!lead) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between pr-6">
              {lead.name}
              <Button variant="ghost" size="icon" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-3 text-sm">
              {lead.email && (
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" /> {lead.email}
                </span>
              )}
              {lead.phone && (
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" /> {lead.phone}
                </span>
              )}
              {lead.valueCents != null && (
                <Badge variant="secondary">{formatCurrencyBRL(lead.valueCents)}</Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Responsável:</span>
              <Select defaultValue={lead.assignedTo?.id ?? "none"} onValueChange={handleAssign}>
                <SelectTrigger className="h-8 w-48 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Ninguém</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Textarea
                placeholder="Adicionar uma nota sobre esse lead..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
              />
              <Button size="sm" onClick={handleAddNote} disabled={savingNote || !note.trim()} className="self-end">
                {savingNote && <Loader2 className="animate-spin" />}
                Salvar nota
              </Button>
            </div>

            <div className="flex flex-col gap-3 border-t border-border pt-3">
              <p className="text-sm font-medium">Histórico</p>
              {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              {!loading && detail?.activities.length === 0 && (
                <p className="text-sm text-muted-foreground">Nenhuma atividade ainda.</p>
              )}
              <div className="flex max-h-64 flex-col gap-3 overflow-y-auto">
                {detail?.activities.map((activity) => (
                  <div key={activity.id} className="text-sm">
                    <p>{activity.content}</p>
                    <p className="text-xs text-muted-foreground">
                      {activity.actor?.name ?? "Sistema"} · {formatDateTime(activity.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {lead.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Essa ação remove o lead e todo o histórico dele. Não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
