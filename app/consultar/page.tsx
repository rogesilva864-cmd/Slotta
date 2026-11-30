import { ConsultClient } from '@/components/consult-client';
import { PublicShell } from '@/components/public-shell';

/** Consulta geral, com a marca do Slotta. Cada empresa tem a sua em /agendar/[slug]/consultar. */
export default function ConsultStatusPage() {
  return (
    <PublicShell>
      <ConsultClient />
    </PublicShell>
  );
}
