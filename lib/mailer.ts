import { TRIAL_DAYS } from '@/lib/trial';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

type EmailContent = { to: string; subject: string; text: string; html: string };

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Nome exibido como remetente: uma linha só e sem caracteres que quebrem o cabeçalho. */
export function emailSenderName(name: string) {
  return name.replace(/[\p{Cc}<>"]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 70);
}

async function sendEmail({ to, subject, text, html, companyName }: EmailContent & { companyName?: string }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.EMAIL_FROM_ADDRESS;
  // E-mails para as clientes saem com o nome da empresa; o endereço de envio é sempre o da plataforma.
  const senderName = (companyName && emailSenderName(companyName)) || process.env.EMAIL_FROM_NAME || 'Slotta';

  if (!apiKey || !senderEmail) {
    // Sem Brevo configurado (.env): não bloqueia o fluxo em desenvolvimento,
    // apenas registra no log do servidor para permitir testar.
    console.warn(`[mailer] BREVO_API_KEY/EMAIL_FROM_ADDRESS não configurados. E-mail "${subject}" para ${to} não enviado.\n${text}`);
    return { delivered: false as const };
  }

  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Falha ao enviar e-mail via Brevo (${response.status}): ${body}`);
  }

  return { delivered: true as const };
}

function layout(title: string, bodyHtml: string, cta?: { url: string; label: string }, companyName?: string) {
  return `
    <div style="background:#071320;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#edf4ff;">
      <div style="max-width:480px;margin:0 auto;background:#0d1826;border:1px solid rgba(148,178,255,0.2);border-radius:16px;padding:32px;">
        ${
          companyName
            ? `<p style="font-size:18px;font-weight:700;color:#edf4ff;margin:0 0 16px;">${escapeHtml(companyName)}</p>`
            : '<p style="text-transform:uppercase;letter-spacing:0.2em;font-size:12px;color:#7dd3fc;margin:0 0 12px;">Slotta</p>'
        }
        <h1 style="font-size:22px;margin:0 0 16px;">${escapeHtml(title)}</h1>
        ${bodyHtml}
        ${
          cta
            ? `<a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#2f7dff;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:999px;font-size:14px;margin-top:8px;">${escapeHtml(cta.label)}</a>`
            : ''
        }
        ${companyName ? '<p style="font-size:12px;color:#8fa6c6;margin:24px 0 0;">Agendamento online por Slotta</p>' : ''}
      </div>
    </div>
  `;
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  return sendEmail({
    to,
    subject: 'Recupere o acesso ao seu painel Slotta',
    text: `Recebemos uma solicitação para redefinir a senha do seu painel Slotta.\n\nAcesse o link abaixo para criar uma nova senha (válido por 30 minutos):\n${resetUrl}\n\nSe você não solicitou isso, pode ignorar este e-mail com segurança.`,
    html: layout(
      'Redefinição de senha',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;">Recebemos uma solicitação para redefinir a senha do seu painel administrativo. Clique no botão abaixo para criar uma nova senha. Este link expira em 30 minutos.</p>`,
      { url: resetUrl, label: 'Criar nova senha' }
    ) +
      `<p style="font-size:12px;line-height:1.6;color:#6f88ab;text-align:center;">Se você não solicitou essa alteração, pode ignorar este e-mail com segurança — sua senha atual continua válida.</p>`,
  });
}

export async function sendNewAppointmentEmail(
  to: string,
  data: { customerName: string; serviceName: string; date: string; startTime: string; panelUrl: string; autoConfirmed?: boolean }
) {
  const line = data.autoConfirmed
    ? `${data.customerName} agendou ${data.serviceName} para ${data.date} às ${data.startTime}. O horário já foi confirmado automaticamente.`
    : `${data.customerName} pediu ${data.serviceName} para ${data.date} às ${data.startTime}.`;
  const title = data.autoConfirmed ? 'Novo agendamento confirmado' : 'Novo pedido de agendamento';
  return sendEmail({
    to,
    subject: `${title} no Slotta`,
    text: data.autoConfirmed ? `${line}\n\nVeja no painel:\n${data.panelUrl}` : `${line}\n\nConfirme ou recuse no painel:\n${data.panelUrl}`,
    html: layout(
      title,
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;">${escapeHtml(line)}</p>`,
      { url: data.panelUrl, label: 'Abrir painel' }
    ),
  });
}

export async function sendReviewRequestEmail(
  to: string,
  data: { customerName: string; companyName: string; reviewUrl: string }
) {
  if (!data.reviewUrl.startsWith('https://')) {
    throw new Error('Link de avaliação inválido: precisa começar com https://');
  }

  return sendEmail({
    to,
    subject: `Como foi seu atendimento na ${data.companyName}?`,
    text: `Olá, ${data.customerName}! Obrigado por escolher a ${data.companyName}.\n\nSua opinião ajuda muito. Avalie em menos de 1 minuto:\n${data.reviewUrl}`,
    html: layout(
      'Como foi seu atendimento?',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;">Olá, ${escapeHtml(data.customerName)}! Obrigado por escolher a <strong style="color:#edf4ff;">${escapeHtml(data.companyName)}</strong>. Sua opinião ajuda muito: leva menos de 1 minuto.</p>`,
      { url: data.reviewUrl, label: 'Avaliar agora' },
      data.companyName
    ),
    companyName: data.companyName,
  });
}

export async function sendWaitlistAvailableEmail(
  to: string,
  data: { customerName: string; companyName: string; serviceName: string; date: string; bookingUrl: string }
) {
  const [year, month, day] = data.date.split('-');
  const when = `${day}/${month}/${year}`;
  const line = `Um horário de ${data.serviceName} abriu na ${data.companyName} para o dia ${when}.`;

  return sendEmail({
    to,
    subject: `Abriu um horário na ${data.companyName}!`,
    text: `Olá, ${data.customerName}!\n\nVocê estava na lista de espera. ${line}\nQuem reservar primeiro garante a vaga:\n${data.bookingUrl}`,
    html: layout(
      'Abriu um horário!',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;">Olá, ${escapeHtml(data.customerName)}! Você estava na lista de espera.</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;">${escapeHtml(line)} Quem reservar primeiro garante a vaga.</p>`,
      { url: data.bookingUrl, label: 'Reservar meu horário' },
      data.companyName
    ),
    companyName: data.companyName,
  });
}

export async function sendTrialEndingEmail(
  to: string,
  data: { adminName: string; companyName: string; daysLeft: number; endsAtLabel: string; panelUrl: string }
) {
  const soon = data.daysLeft <= 1;
  const when = soon ? 'em menos de 24 horas' : `em ${data.daysLeft} dias`;
  const subject = soon ? 'Seu teste grátis do Slotta termina em breve' : `Seu teste grátis do Slotta termina em ${data.daysLeft} dias`;
  const line = `O teste grátis da ${data.companyName} termina ${when} (${data.endsAtLabel}). Para continuar usando o painel sem interrupção, assine o plano — leva menos de 2 minutos.`;
  const reassurance = 'Seus clientes, serviços e agendamentos continuam salvos; só o acesso ao painel é pausado se a assinatura não for feita.';

  return sendEmail({
    to,
    subject,
    text: `Olá, ${data.adminName}!\n\n${line}\n${reassurance}\n\nAssinar agora:\n${data.panelUrl}`,
    html: layout(
      soon ? 'Seu teste termina em breve' : `Seu teste termina em ${data.daysLeft} dias`,
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;">Olá, ${escapeHtml(data.adminName)}!</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;">${escapeHtml(line)}</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;">${escapeHtml(reassurance)}</p>`,
      { url: data.panelUrl, label: 'Assinar agora' }
    ),
  });
}

export async function sendTrialExpiredEmail(
  to: string,
  data: { adminName: string; companyName: string; panelUrl: string }
) {
  const line = `O teste grátis da ${data.companyName} terminou e o acesso ao painel está pausado. Assine o plano para voltar a usar tudo de onde parou — leva menos de 2 minutos.`;
  const reassurance = 'Seus clientes, serviços e agendamentos continuam salvos e voltam assim que a assinatura for feita.';

  return sendEmail({
    to,
    subject: 'Seu teste grátis do Slotta terminou',
    text: `Olá, ${data.adminName}!\n\n${line}\n${reassurance}\n\nAssinar e voltar ao painel:\n${data.panelUrl}`,
    html: layout(
      'Seu teste grátis terminou',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;">Olá, ${escapeHtml(data.adminName)}!</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;">${escapeHtml(line)}</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;">${escapeHtml(reassurance)}</p>`,
      { url: data.panelUrl, label: 'Assinar e voltar ao painel' }
    ),
  });
}

export async function sendPlatformNewCompanyEmail(to: string, data: { name: string; email: string; publicUrl: string }) {
  return sendEmail({
    to,
    subject: `Novo cadastro no Slotta: ${data.name}`,
    text: `${data.name} (${data.email}) acabou de cadastrar uma empresa no Slotta e começou o teste grátis de ${TRIAL_DAYS} dias.\n\nPágina pública: ${data.publicUrl}`,
    html: layout(
      'Novo cadastro no Slotta',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;"><strong style="color:#edf4ff;">${escapeHtml(data.name)}</strong> (${escapeHtml(data.email)}) acabou de cadastrar uma empresa e começou o teste grátis de ${TRIAL_DAYS} dias.</p>`,
      { url: data.publicUrl, label: 'Ver página pública' }
    ),
  });
}

export async function sendPlatformNewSubscriberEmail(to: string, data: { name: string; email: string }) {
  return sendEmail({
    to,
    subject: `Nova assinatura paga: ${data.name}`,
    text: `${data.name} (${data.email}) acabou de assinar o Plano Slotta — primeiro pagamento confirmado pelo Stripe.`,
    html: layout(
      'Nova assinatura paga! 🎉',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;"><strong style="color:#edf4ff;">${escapeHtml(data.name)}</strong> (${escapeHtml(data.email)}) acabou de assinar o Plano Slotta — primeiro pagamento confirmado pelo Stripe.</p>`
    ),
  });
}

export async function sendPlatformFirstLoginEmail(to: string, data: { name: string; email: string; publicUrl: string }) {
  return sendEmail({
    to,
    subject: `Primeiro acesso no Slotta: ${data.name}`,
    text: `${data.name} (${data.email}) entrou no painel do Slotta pela primeira vez.\n\nPágina pública: ${data.publicUrl}`,
    html: layout(
      'Primeiro acesso no Slotta 👋',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;"><strong style="color:#edf4ff;">${escapeHtml(data.name)}</strong> (${escapeHtml(data.email)}) entrou no painel do Slotta pela primeira vez.</p>`,
      { url: data.publicUrl, label: 'Ver página pública' }
    ),
  });
}

export async function sendPlatformFirstAppointmentEmail(
  to: string,
  data: { name: string; email: string; serviceName: string; date: string; startTime: string; publicUrl: string }
) {
  const [year, month, day] = data.date.split('-');
  const when = `${day}/${month}/${year} às ${data.startTime}`;
  return sendEmail({
    to,
    subject: `Primeiro agendamento no Slotta: ${data.name}`,
    text: `${data.name} (${data.email}) recebeu o primeiro agendamento pelo Slotta: ${data.serviceName}, ${when}.\n\nPágina pública: ${data.publicUrl}`,
    html: layout(
      'Primeiro agendamento! 🎉',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;"><strong style="color:#edf4ff;">${escapeHtml(data.name)}</strong> (${escapeHtml(data.email)}) recebeu o primeiro agendamento pelo Slotta.</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0;"><strong style="color:#edf4ff;">${escapeHtml(data.serviceName)}</strong>, ${escapeHtml(when)}.</p>`,
      { url: data.publicUrl, label: 'Ver página pública' }
    ),
  });
}

export async function sendPlatformSubscriptionCanceledEmail(to: string, data: { name: string; email: string; accessUntilLabel: string }) {
  return sendEmail({
    to,
    subject: `Cancelamento de assinatura: ${data.name}`,
    text: `${data.name} (${data.email}) pediu o cancelamento da assinatura. O acesso continua até ${data.accessUntilLabel}, sem nova cobrança depois disso.`,
    html: layout(
      'Uma assinatura foi cancelada',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;"><strong style="color:#edf4ff;">${escapeHtml(data.name)}</strong> (${escapeHtml(data.email)}) pediu o cancelamento da assinatura.</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0;">O acesso continua até <strong style="color:#edf4ff;">${escapeHtml(data.accessUntilLabel)}</strong>, sem nova cobrança depois disso.</p>`
    ),
  });
}

export async function sendAppointmentCancelledEmail(
  to: string,
  data: { customerName: string; companyName: string; serviceName: string; date: string; startTime: string; reason: string; bookingUrl: string }
) {
  const [year, month, day] = data.date.split('-');
  const when = `${day}/${month}/${year} às ${data.startTime}`;
  const line = `Seu horário de ${data.serviceName} na ${data.companyName}, marcado para ${when}, precisou ser cancelado.`;

  return sendEmail({
    to,
    subject: `Seu horário na ${data.companyName} foi cancelado`,
    text: `Olá, ${data.customerName}!

${line}
Motivo: ${data.reason}

Pedimos desculpas pelo imprevisto. Para escolher um novo horário, acesse:
${data.bookingUrl}`,
    html: layout(
      'Seu horário foi cancelado',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;">Olá, ${escapeHtml(data.customerName)}!</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 12px;">${escapeHtml(line)}</p><p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;"><strong style="color:#edf4ff;">Motivo:</strong> ${escapeHtml(data.reason)}<br/>Pedimos desculpas pelo imprevisto.</p>`,
      { url: data.bookingUrl, label: 'Escolher novo horário' },
      data.companyName
    ),
    companyName: data.companyName,
  });
}

export async function sendAppointmentCancelledByClientEmail(
  to: string,
  data: { customerName: string; serviceName: string; date: string; startTime: string; panelUrl: string }
) {
  const line = `${data.customerName} cancelou o horário de ${data.serviceName} marcado para ${data.date} às ${data.startTime}.`;
  return sendEmail({
    to,
    subject: 'Um cliente cancelou o agendamento',
    text: `${line}\n\nVeja no painel:\n${data.panelUrl}`,
    html: layout(
      'Cliente cancelou o agendamento',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;">${escapeHtml(line)}</p>`,
      { url: data.panelUrl, label: 'Abrir painel' }
    ),
  });
}

export async function sendAppointmentRescheduledEmail(
  to: string,
  data: {
    customerName: string;
    serviceName: string;
    previousDate: string;
    previousStartTime: string;
    date: string;
    startTime: string;
    panelUrl: string;
  }
) {
  const line = `${data.customerName} remarcou o horário de ${data.serviceName}: de ${data.previousDate} às ${data.previousStartTime} para ${data.date} às ${data.startTime}. O pedido está pendente de confirmação.`;
  return sendEmail({
    to,
    subject: 'Um cliente remarcou o agendamento',
    text: `${line}\n\nConfirme ou recuse no painel:\n${data.panelUrl}`,
    html: layout(
      'Cliente remarcou o agendamento',
      `<p style="font-size:14px;line-height:1.6;color:#aac0dd;margin:0 0 24px;">${escapeHtml(line)}</p>`,
      { url: data.panelUrl, label: 'Abrir painel' }
    ),
  });
}

export async function sendDailyDigestEmail(
  to: string,
  data: { dateLabel: string; items: { time: string; customerName: string; serviceName: string; status: string }[]; panelUrl: string }
) {
  const text = [
    `Agenda de ${data.dateLabel}:`,
    ...data.items.map((item) => `${item.time} - ${item.customerName} (${item.serviceName}) [${item.status}]`),
    '',
    `Painel: ${data.panelUrl}`,
  ].join('\n');

  const rows = data.items
    .map(
      (item) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#7dd3fc;font-weight:600;">${escapeHtml(item.time)}</td><td style="padding:6px 0;color:#edf4ff;">${escapeHtml(item.customerName)} <span style="color:#6f88ab;">· ${escapeHtml(item.serviceName)} · ${escapeHtml(item.status)}</span></td></tr>`
    )
    .join('');

  return sendEmail({
    to,
    subject: `Sua agenda de hoje: ${data.items.length} ${data.items.length === 1 ? 'horário' : 'horários'}`,
    text,
    html: layout(
      `Agenda de ${data.dateLabel}`,
      `<table style="font-size:14px;line-height:1.5;margin:0 0 24px;border-collapse:collapse;">${rows}</table>`,
      { url: data.panelUrl, label: 'Abrir painel' }
    ),
  });
}
