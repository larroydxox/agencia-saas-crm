"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, LogIn, Ban, CheckCircle2, Trash2, Eye } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setTenantStatusAction, deleteTenantAction } from "@/server/actions/tenant-actions";

interface TenantForActions {
  id: string;
  name: string;
  status: "ACTIVE" | "TRIAL" | "SUSPENDED" | "CANCELED";
}

export function TenantRowActions({ tenant }: { tenant: TenantForActions }) {
  const router = useRouter();
  const [suspendOpen, setSuspendOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [confirmName, setConfirmName] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function handleSuspend() {
    setBusy(true);
    const result = await setTenantStatusAction(tenant.id, "SUSPENDED", reason || undefined);
    setBusy(false);
    setSuspendOpen(false);
    if (result.success) {
      toast.success(`${tenant.name} suspenso.`);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleReactivate() {
    setBusy(true);
    const result = await setTenantStatusAction(tenant.id, "ACTIVE");
    setBusy(false);
    if (result.success) {
      toast.success(`${tenant.name} reativado.`);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleDelete() {
    setBusy(true);
    const result = await deleteTenantAction(tenant.id);
    setBusy(false);
    setDeleteOpen(false);
    if (result.success) {
      toast.success(`${tenant.name} excluído.`);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/admin/tenants/${tenant.id}`}>
              <Eye className="mr-2 h-4 w-4" /> Ver detalhes
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <form action="/api/super-admin/impersonate" method="POST" className="w-full">
              <input type="hidden" name="tenantId" value={tenant.id} />
              <button type="submit" className="flex w-full items-center">
                <LogIn className="mr-2 h-4 w-4" /> Entrar como este tenant
              </button>
            </form>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {tenant.status === "SUSPENDED" ? (
            <DropdownMenuItem onClick={handleReactivate} disabled={busy}>
              <CheckCircle2 className="mr-2 h-4 w-4" /> Reativar
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setSuspendOpen(true)}>
              <Ban className="mr-2 h-4 w-4" /> Suspender
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" /> Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={suspendOpen} onOpenChange={setSuspendOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Suspender {tenant.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              O tenant perde acesso ao painel imediatamente até ser reativado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reason">Motivo (opcional, fica registrado na auditoria)</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex: pagamento em atraso"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={handleSuspend}>
              Suspender
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {tenant.name} permanentemente?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso apaga todos os leads, mensagens, reviews e usuários desse tenant. Não pode ser
              desfeito. Digite <strong>{tenant.name}</strong> pra confirmar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy || confirmName !== tenant.name}
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir definitivamente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
