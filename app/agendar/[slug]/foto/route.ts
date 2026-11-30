import { prisma } from '@/lib/prisma';
import { isValidCompanyLogo } from '@/lib/company-logo';
import { companyInitials } from '@/lib/initials';
import { resolveTheme } from '@/lib/theme';

export const dynamic = 'force-dynamic';

const HEADERS = {
  'Cache-Control': 'public, max-age=300',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
};

/** Foto da empresa como arquivo (ícone da aba e prévia do link); sem foto, as iniciais. */
export async function GET(_request: Request, { params }: { params: { slug: string } }) {
  const company = await prisma.company.findUnique({
    where: { slug: params.slug },
    select: { name: true, logo: true, themeColor: true, themeMode: true },
  });

  if (!company) return new Response('Não encontrado.', { status: 404 });

  if (isValidCompanyLogo(company.logo)) {
    const [head, base64] = company.logo.split(',');
    const type = head.slice('data:'.length, head.indexOf(';'));
    return new Response(new Uint8Array(Buffer.from(base64, 'base64')), { headers: { ...HEADERS, 'Content-Type': type } });
  }

  // companyInitials só devolve letras e números, então não há o que escapar no SVG.
  const { palette } = resolveTheme(company.themeColor, company.themeMode);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${palette.button}"/><text x="50" y="50" dy=".36em" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="44" fill="${palette.onButton}">${companyInitials(company.name)}</text></svg>`;
  return new Response(svg, { headers: { ...HEADERS, 'Content-Type': 'image/svg+xml; charset=utf-8' } });
}
