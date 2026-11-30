import { cache } from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { ConsultClient } from '@/components/consult-client';
import { PublicShell } from '@/components/public-shell';
import { companyMetadata } from '@/lib/company-metadata';
import { prisma } from '@/lib/prisma';
import { resolveTheme } from '@/lib/theme';

type Props = { params: { slug: string } };

const getCompany = cache((slug: string) =>
  prisma.company.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, description: true, logo: true, themeColor: true, themeMode: true, updatedAt: true },
  })
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const company = await getCompany(params.slug);
  return company ? companyMetadata(company, 'Meu agendamento', '/consultar') : {};
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const company = await getCompany(params.slug);
  return { themeColor: resolveTheme(company?.themeColor, company?.themeMode).palette.bg };
}

export default async function CompanyConsultPage({ params }: Props) {
  const company = await getCompany(params.slug);

  if (!company) {
    notFound();
  }

  const { id, name, slug, logo } = company;

  return (
    <PublicShell color={company.themeColor} mode={company.themeMode}>
      <ConsultClient company={{ id, name, slug, logo }} />
    </PublicShell>
  );
}
