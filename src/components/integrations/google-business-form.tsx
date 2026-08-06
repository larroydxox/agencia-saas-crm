"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveGoogleBusinessDataAction } from "@/server/actions/integration-actions";

interface ManualData {
  profileUrl?: string;
  publicReviewUrl?: string;
  manualRating?: number;
  manualReviewCount?: number;
  notes?: string;
}

export function GoogleBusinessForm({ initial }: { initial: ManualData | null }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await saveGoogleBusinessDataAction(formData);
    setPending(false);
    if (result.success) {
      toast.success("Dados do Google Meu Negócio salvos.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <form action={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="profileUrl">Link do perfil (Google Maps)</Label>
          <Input
            id="profileUrl"
            name="profileUrl"
            placeholder="https://maps.app.goo.gl/..."
            defaultValue={initial?.profileUrl ?? ""}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="publicReviewUrl">Link direto pra deixar review</Label>
          <Input
            id="publicReviewUrl"
            name="publicReviewUrl"
            placeholder="https://g.page/r/.../review"
            defaultValue={initial?.publicReviewUrl ?? ""}
          />
          <p className="text-xs text-muted-foreground">
            Usado pelo roteamento de feedback (nota ≥ 4 manda esse link pro cliente).
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="manualRating">Nota atual no Google (manual)</Label>
          <Input
            id="manualRating"
            name="manualRating"
            type="number"
            step="0.1"
            min={1}
            max={5}
            defaultValue={initial?.manualRating ?? ""}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="manualReviewCount">Total de reviews (manual)</Label>
          <Input
            id="manualReviewCount"
            name="manualReviewCount"
            type="number"
            min={0}
            defaultValue={initial?.manualReviewCount ?? ""}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">Notas internas</Label>
        <Textarea id="notes" name="notes" rows={2} defaultValue={initial?.notes ?? ""} />
      </div>
      <Button type="submit" disabled={pending} className="self-end">
        {pending ? <Loader2 className="animate-spin" /> : <Save className="h-4 w-4" />}
        Salvar
      </Button>
    </form>
  );
}
