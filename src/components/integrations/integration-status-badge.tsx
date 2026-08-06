import { Badge } from "@/components/ui/badge";

export function IntegrationStatusBadge({ configured }: { configured: boolean }) {
  return configured ? (
    <Badge variant="success">Configurado</Badge>
  ) : (
    <Badge variant="secondary">Modo simulado</Badge>
  );
}
