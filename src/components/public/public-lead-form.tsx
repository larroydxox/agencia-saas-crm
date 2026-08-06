"use client";

import * as React from "react";
import { useFormState, useFormStatus } from "react-dom";
import { CheckCircle2, Loader2 } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitPublicLeadAction } from "@/server/actions/landing-page-actions";

const initialState = { success: false as const, error: "" };

function SubmitButton({ ctaText, color }: { ctaText: string; color: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      style={{ backgroundColor: color }}
      className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {ctaText}
    </button>
  );
}

export function PublicLeadForm({
  tenantSlug,
  landingPageId,
  ctaText,
  themeColor,
}: {
  tenantSlug: string;
  landingPageId: string;
  ctaText: string;
  themeColor: string;
}) {
  const boundAction = submitPublicLeadAction.bind(null, tenantSlug, landingPageId);
  const [state, formAction] = useFormState(boundAction, initialState);

  if (state.success) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-8 text-center shadow-sm">
        <CheckCircle2 className="h-10 w-10" style={{ color: themeColor }} />
        <p className="text-lg font-semibold">Recebemos seu contato!</p>
        <p className="text-sm text-muted-foreground">
          Nossa equipe vai te responder em breve. Obrigado!
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Nome</Label>
        <Input id="name" name="name" required placeholder="Seu nome" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" placeholder="voce@email.com" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="phone">WhatsApp</Label>
        <Input id="phone" name="phone" type="tel" placeholder="(11) 90000-0000" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="message">Mensagem (opcional)</Label>
        <Textarea id="message" name="message" rows={3} placeholder="Como podemos te ajudar?" />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <SubmitButton ctaText={ctaText} color={themeColor} />
    </form>
  );
}
