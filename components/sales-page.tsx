import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { BellRing, CheckCircle2, Clock3, ListChecks } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { whatsappLink } from '@/components/admin/types';
import { PLAN_PRICE_LABEL, TRIAL_DAYS } from '@/lib/billing';

export const salesMetadata: Metadata = {
  title: 'Slotta: agendamento online para beleza e bem-estar',
  description: `Sua cliente escolhe o serviço e o horário pelo celular. Teste o Slotta por ${TRIAL_DAYS} dias grátis, sem cartão.`,
};

const DEMO_PATH = '/agendar/studio-exemplo';

const benefits = [
  {
    icon: BellRing,
    title: 'Lembrete pelo WhatsApp',
    text: 'A cliente recebe a confirmação e os lembretes do horário. Você escolhe quando eles são enviados.',
  },
  {
    icon: Clock3,
    title: 'Prazo para desmarcar',
    text: 'Você define até quando a cliente pode cancelar ou remarcar pela página. Depois disso, ela precisa falar com você.',
  },
  {
    icon: ListChecks,
    title: 'Lista de espera',
    text: 'O dia lotou? A cliente entra na lista e é avisada se abrir um horário.',
  },
];

const screens = [
  {
    src: '/beleza/demo-marca.png',
    alt: 'Página de exemplo em rosé com fundo claro, com o nome do estúdio em destaque',
    title: 'Com a sua cara',
    text: 'Sua foto ou logo, seu nome e as cores que você escolher.',
  },
  {
    src: '/beleza/demo-servicos.png',
    alt: 'Página de exemplo do Slotta com a lista de serviços, preços e duração',
    title: 'Ela escolhe o serviço',
    text: 'Com o preço e a duração que você cadastrou.',
  },
  {
    src: '/beleza/demo-horarios.png',
    alt: 'Página de exemplo do Slotta com os horários livres para escolher',
    title: 'Ela escolhe o horário',
    text: 'Só aparecem os horários livres da sua agenda.',
  },
];

/** Página de apresentação do Slotta: a mesma em / e em /beleza (links usados nas abordagens). */
export function SalesPage() {
  const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;
  const supportLink = supportPhone
    ? whatsappLink(supportPhone, 'Olá! Vi a página do Slotta para profissionais de beleza e quero tirar uma dúvida.')
    : null;

  return (
    <main className="px-4 pb-16 pt-8 text-white">
      <div className="mx-auto max-w-5xl">
        <section className="card hero-card p-6 text-center md:p-12">
          <div className="relative mx-auto max-w-3xl">
            <p className="text-sm font-semibold text-cyan-200">Para profissionais de beleza e bem-estar que atendem com hora marcada</p>
            <h1 className="mt-4 text-balance text-4xl font-extrabold leading-tight md:text-6xl">
              Sua página de agendamento com <span className="gradient-text">sua foto, seu nome e suas cores.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-slate-300 md:text-lg">
              Coloque seu link na bio do Instagram ou envie pelo WhatsApp. A cliente vê seus horários livres e agenda na hora.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/cadastro" className="btn-primary">Testar {TRIAL_DAYS} dias grátis</Link>
              <a href={DEMO_PATH} target="_blank" rel="noopener" className="btn-secondary">Ver uma página de exemplo</a>
            </div>
            <p className="mt-4 text-sm font-semibold text-emerald-200">Sem cartão de crédito para testar</p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 border-t border-white/10 pt-5 text-sm text-slate-300 sm:flex-row sm:gap-6">
              <p>
                Já usa o Slotta?{' '}
                <Link href="/admin/login" className="font-semibold text-cyan-300 underline underline-offset-4 hover:text-cyan-200">Entrar no painel</Link>
              </p>
              <p>
                Tem um horário marcado?{' '}
                <Link href="/consultar" className="font-semibold text-cyan-300 underline underline-offset-4 hover:text-cyan-200">Consulte aqui</Link>
              </p>
            </div>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-center text-2xl font-bold md:text-3xl">O que a sua cliente vê</h2>
          <p className="mt-2 text-center text-slate-300">Imagens da nossa página de exemplo, com serviços de sobrancelhas. Você escolhe as cores da sua.</p>
          <div className="mx-auto mt-6 grid max-w-md gap-6 md:max-w-none md:grid-cols-3">
            {screens.map((screen) => (
              <figure key={screen.src} className="card overflow-hidden">
                <Image src={screen.src} alt={screen.alt} width={780} height={840} className="aspect-[780/840] w-full object-cover object-top" />
                <figcaption className="border-t border-white/10 p-5">
                  <p className="text-lg font-semibold">{screen.title}</p>
                  <p className="mt-1 text-slate-300">{screen.text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-center text-2xl font-bold md:text-3xl">Mais controle sobre a sua agenda</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {benefits.map((benefit) => (
              <div key={benefit.title} className="feature-box">
                <benefit.icon size={24} className="text-cyan-300" aria-hidden />
                <h3 className="mt-4 text-lg font-semibold">{benefit.title}</h3>
                <p className="feature-text">{benefit.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card mx-auto mt-12 max-w-2xl p-6 text-center md:p-10">
          <h2 className="text-2xl font-bold md:text-3xl">Teste grátis por {TRIAL_DAYS} dias</h2>
          <p className="mt-3 text-slate-300">
            Se quiser continuar depois do teste, o plano custa <strong className="text-white">{PLAN_PRICE_LABEL} por mês</strong>.
          </p>
          <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left text-slate-200">
            {['Todos os recursos em um único plano', 'Sem taxa de adesão', 'Cancele quando quiser pelo painel'].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 size={18} className="mt-1 shrink-0 text-emerald-300" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <Link href="/cadastro" className="btn-primary mt-7 w-full sm:w-auto">Criar minha página</Link>
          {supportLink ? (
            <p className="mt-5 text-slate-300">
              Ficou com alguma dúvida?{' '}
              <a href={supportLink} target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-300 underline underline-offset-4 hover:text-cyan-200">
                Fale com a gente pelo WhatsApp
              </a>
            </p>
          ) : null}
        </section>

        <SiteFooter />
      </div>
    </main>
  );
}
