import type { Metadata } from 'next';

type CompanyForMetadata = { name: string; slug: string; description: string | null; logo: string | null; updatedAt: Date };

/**
 * Título, ícone e prévia do link (WhatsApp, Instagram...) com a marca da
 * empresa. `manifest: null` evita que a página seja instalada como "Slotta".
 */
export function companyMetadata(company: CompanyForMetadata, title: string, path = ''): Metadata {
  const fullTitle = `${title} · ${company.name}`;
  const description = company.description?.trim() || `Escolha o serviço, o dia e o horário com ${company.name}.`;
  // A versão muda quando a empresa é editada, para a foto nova não ficar presa no cache.
  const picture = `/agendar/${company.slug}/foto?v=${company.updatedAt.getTime()}`;
  // SVG (iniciais) serve de ícone, mas não é aceito na prévia do link.
  const images = company.logo ? [{ url: picture, alt: company.name }] : undefined;

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
    title: fullTitle,
    description,
    applicationName: company.name,
    appleWebApp: { title: company.name },
    manifest: null,
    icons: company.logo ? [{ rel: 'icon', url: picture }, { rel: 'apple-touch-icon', url: picture }] : [{ rel: 'icon', url: picture }],
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: company.name,
      title: fullTitle,
      description,
      url: `/agendar/${company.slug}${path}`,
      images,
    },
    twitter: { card: 'summary', title: fullTitle, description, images: company.logo ? [picture] : undefined },
  };
}
