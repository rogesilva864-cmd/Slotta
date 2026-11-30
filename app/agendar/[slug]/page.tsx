import { cache } from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { BookingClient } from '@/components/booking-client';
import { PublicShell } from '@/components/public-shell';
import { companyMetadata } from '@/lib/company-metadata';
import { prisma } from '@/lib/prisma';
import { resolveTheme } from '@/lib/theme';

type Props = { params: { slug: string }; searchParams: { data?: string; servico?: string } };

// Uma consulta só, usada pelo título, pela cor do navegador e pela página.
const getCompany = cache((slug: string) =>
  prisma.company.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, description: true, autoConfirm: true, logo: true, themeColor: true, themeMode: true, updatedAt: true },
  })
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const company = await getCompany(params.slug);
  return company ? companyMetadata(company, 'Agende seu horário') : {};
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const company = await getCompany(params.slug);
  return { themeColor: resolveTheme(company?.themeColor, company?.themeMode).palette.bg };
}

export default async function CompanyBookingPage({ params, searchParams }: Props) {
  const company = await getCompany(params.slug);

  if (!company) {
    notFound();
  }

  const services = await prisma.service.findMany({
    where: { companyId: company.id, active: true },
    orderBy: { name: 'asc' },
  });

  const initialDate = typeof searchParams.data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.data) ? searchParams.data : undefined;
  const initialServiceId = services.find((service) => service.id === searchParams.servico)?.id;

  // Só os campos que a página pública usa: este objeto vai inteiro para o navegador.
  const { id, name, slug, description, autoConfirm, logo } = company;

  return (
    <PublicShell color={company.themeColor} mode={company.themeMode}>
      <BookingClient
        company={{ id, name, slug, description, autoConfirm, logo }}
        services={services}
        initialDate={initialDate}
        initialServiceId={initialServiceId}
      />
    </PublicShell>
  );
}
