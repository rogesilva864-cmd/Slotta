'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';

/**
 * Barra com a logo do Slotta: só nas páginas do próprio Slotta (vendas,
 * cadastro, login...). Na página pública e no painel, quem aparece é a empresa.
 */
export function BrandBar() {
  const pathname = usePathname() ?? '/';
  const isCompanyPage = pathname.startsWith('/agendar/') || pathname === '/admin';
  if (isCompanyPage) return null;

  return (
    <div className="brand-bar">
      <div className="brand-wrap">
        <Image src="/logo-barra-superior.jpeg" alt="Slotta" width={640} height={256} priority className="brand-logo" />
      </div>
    </div>
  );
}
