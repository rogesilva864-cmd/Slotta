import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { whatsappLink } from '@/components/admin/types';

export const metadata: Metadata = {
  title: 'Política de Privacidade — Slotta',
  description: 'Como o Slotta coleta, usa, compartilha e guarda dados pessoais.',
};

// Este texto descreve o funcionamento real do sistema. Ao incluir um Pixel, um
// fornecedor novo ou mudar o prazo dos backups, atualize a política e a data.
const UPDATED_AT = '30 de novembro de 2026';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold text-white">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-slate-300">{children}</div>
    </section>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

export default function PrivacyPage() {
  const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;
  const supportLink = supportPhone ? whatsappLink(supportPhone, 'Olá! Quero falar sobre meus dados pessoais no Slotta.') : null;

  return (
    <main className="px-4 pb-16 pt-8 text-white">
      <div className="mx-auto max-w-3xl">
        <article className="card p-6 md:p-10">
          <h1 className="text-3xl font-extrabold md:text-4xl">Política de Privacidade</h1>
          <p className="mt-2 text-sm text-slate-400">Última atualização: {UPDATED_AT}</p>
          <p className="mt-5 leading-relaxed text-slate-300">
            Esta política explica como o Slotta trata dados pessoais, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).
          </p>

          <Section title="1. Quem é responsável pelos dados">
            <p>O Slotta é um produto de <strong>66.202.438 ROGERIO SILVA CRUZ</strong>, CNPJ 66.202.438/0001-60, de Ubá/MG.</p>
            <List
              items={[
                <><strong>Dados de quem contrata o Slotta</strong> (empresas e profissionais): o Slotta é o controlador e decide como esses dados são usados para oferecer o serviço.</>,
                <><strong>Dados de quem agenda um horário:</strong> em geral, a empresa ou o profissional que oferece o atendimento é o controlador. O Slotta trata esses dados em nome dele, como operador.</>,
              ]}
            />
          </Section>

          <Section title="2. Quais dados tratamos">
            <p><strong>De empresas e profissionais:</strong></p>
            <List
              items={[
                'nome da empresa, descrição, telefone, e-mail e foto de perfil, se enviada;',
                'nome e e-mail do responsável e senha, guardada de forma codificada, sem o texto original;',
                'serviços, preços, horários e configurações;',
                'situação do teste ou da assinatura e códigos de identificação da Stripe. Os dados do cartão são informados diretamente à Stripe e não ficam guardados no Slotta;',
                'dados técnicos do navegador usados para enviar notificações, quando elas são ativadas.',
              ]}
            />
            <p><strong>De quem agenda um horário ou entra na lista de espera:</strong></p>
            <List
              items={[
                'nome, telefone e, se informado, e-mail;',
                'empresa, serviço, data, horário, valor e situação do agendamento;',
                'observações escritas no agendamento. Por segurança, não inclua informações de saúde nem outros dados sensíveis nesse campo;',
                'registros dos avisos enviados, como data, resultado e possíveis erros.',
              ]}
            />
            <p>
              <strong>Dados de segurança:</strong> usamos temporariamente o endereço IP e, em alguns casos, dados como telefone ou e-mail para limitar tentativas
              e evitar abusos. Nossos fornecedores de hospedagem também podem gerar registros técnicos de acesso.
            </p>
          </Section>

          <Section title="3. Para que usamos os dados">
            <List
              items={[
                'criar e manter contas, mostrar as páginas de agendamento e organizar a agenda (execução de contrato ou procedimentos anteriores a ele);',
                'enviar confirmações, lembretes, cancelamentos e avisos da lista de espera por WhatsApp ou e-mail (execução do serviço solicitado);',
                'enviar convites para avaliar o atendimento, quando a empresa ativa essa opção. A empresa define a base legal adequada para esse envio;',
                'avisar as empresas sobre agendamentos, teste grátis, assinatura e assuntos da conta (execução de contrato);',
                'acompanhar o primeiro uso da conta, oferecer suporte, proteger o sistema e evitar abusos (legítimo interesse, respeitando os direitos das pessoas);',
                'cumprir obrigações legais e exercer direitos, quando necessário.',
              ]}
            />
            <p>Não vendemos dados pessoais.</p>
          </Section>

          <Section title="4. Com quem compartilhamos">
            <p>
              Os dados de um agendamento ficam disponíveis para a empresa escolhida. As informações públicas da empresa, como nome, descrição, foto e serviços,
              aparecem na página de agendamento. Também usamos fornecedores para manter o serviço funcionando:
            </p>
            <List
              items={[
                <><strong>Railway:</strong> hospedagem do sistema e do banco de dados;</>,
                <><strong>Cloudflare:</strong> armazenamento de cópias de segurança;</>,
                <><strong>Meta (WhatsApp):</strong> envio de mensagens;</>,
                <><strong>Brevo:</strong> envio de e-mails;</>,
                <><strong>Stripe:</strong> pagamentos e assinaturas;</>,
                <><strong>Serviços de notificação do navegador</strong> (como os da Google, Apple ou Mozilla): entrega de notificações às empresas que as ativam.</>,
              ]}
            />
            <p>
              Cada fornecedor recebe os dados necessários para sua função. Alguns podem tratar dados fora do Brasil. Nesses casos, a transferência deve seguir
              as regras da LGPD. Também podemos fornecer dados por obrigação legal ou ordem de autoridade competente.
            </p>
          </Section>

          <Section title="5. Consulta de agendamentos">
            <p>
              Na <Link href="/consultar" className="text-cyan-300 underline underline-offset-4">página de consulta</Link>, é possível localizar agendamentos usando
              o telefone, o e-mail ou o código do agendamento. A consulta mostra o nome informado, o serviço, a data, o horário e a situação. Ela também
              pode informar a empresa e o contato dela. Não mostra o telefone, o e-mail nem as observações de quem agendou.
            </p>
            <p>
              Não é necessário criar uma conta ou usar uma senha. Por isso, quem tiver uma dessas informações pode consultar o agendamento e, quando essa
              opção estiver disponível, cancelar ou remarcar. Não compartilhe o código do seu agendamento com pessoas em quem você não confia.
            </p>
          </Section>

          <Section title="6. Cookies e armazenamento no navegador">
            <p>
              Usamos um cookie necessário para manter a empresa conectada ao painel. Ele dura até 12 horas. O painel também pode guardar no navegador uma
              preferência de exibição. Atualmente, <strong>o Slotta não usa cookies de publicidade nem o Pixel da Meta</strong>.
            </p>
            <p>Ao sair do Slotta para outro serviço, como Instagram, WhatsApp ou Stripe, vale a política de privacidade desse serviço.</p>
          </Section>

          <Section title="7. Por quanto tempo guardamos">
            <List
              items={[
                'Os dados das contas e dos agendamentos ficam guardados enquanto forem necessários para oferecer o serviço, atender a um pedido ou cumprir obrigações legais. O fim do teste ou da assinatura não apaga a conta automaticamente.',
                'Os registros da lista de espera são apagados automaticamente depois da data escolhida.',
                'Fazemos cópias de segurança diárias. As cópias no servidor são substituídas aos poucos, e mantemos as 7 mais recentes. As cópias externas ainda não têm um prazo de exclusão automática. Por isso, um dado apagado do sistema pode permanecer nelas. Se uma cópia for restaurada, aplicaremos novamente as exclusões já atendidas.',
              ]}
            />
          </Section>

          <Section title="8. Seus direitos">
            <p>
              Nos casos previstos na LGPD, você pode pedir confirmação do tratamento, acesso, correção, anonimização, bloqueio, exclusão, portabilidade,
              informações sobre compartilhamento e revogação do consentimento, quando ele tiver sido usado. Também pode se opor a tratamentos irregulares.
            </p>
            <p>
              <strong>Se você agendou um horário,</strong> fale primeiro com a empresa que atendeu você. Se preferir falar com o Slotta, encaminharemos o pedido
              à empresa quando necessário. Podemos pedir informações para confirmar sua identidade. Alguns dados podem ser mantidos quando a lei permitir ou exigir.
            </p>
            <p>Você também pode fazer uma reclamação à Autoridade Nacional de Proteção de Dados (ANPD).</p>
          </Section>

          <Section title="9. Segurança">
            <p>
              Usamos conexão criptografada (HTTPS), senhas codificadas, acesso ao painel com login e limites contra abusos. Nenhum sistema é totalmente
              livre de riscos. Se houver um incidente que possa causar risco ou dano relevante, adotaremos as medidas e comunicações exigidas pela LGPD.
            </p>
          </Section>

          <Section title="10. Crianças e adolescentes">
            <p>
              O cadastro de empresas é destinado a maiores de 18 anos. Quando o atendimento for para uma criança ou adolescente, recomendamos que o
              responsável faça o agendamento. A empresa deve seguir as regras aplicáveis ao atendimento e aos dados dessas pessoas.
            </p>
          </Section>

          <Section title="11. Contato e mudanças nesta política">
            <p>
              Para tratar de privacidade ou fazer um pedido sobre seus dados,{' '}
              {supportLink ? (
                <a href={supportLink} target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-300 underline underline-offset-4">
                  fale com o Slotta pelo WhatsApp
                </a>
              ) : (
                'fale com o Slotta pelo canal de suporte'
              )}
              .
            </p>
            <p>
              Podemos atualizar esta política quando o serviço ou a lei mudar. A data da última atualização fica no início da página. Mudanças importantes
              serão informadas por um meio adequado.
            </p>
          </Section>
        </article>

        <SiteFooter />
      </div>
    </main>
  );
}
