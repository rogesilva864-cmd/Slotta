import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sendAppointmentCancelledEmail, sendNewAppointmentEmail, sendReviewRequestEmail, sendWaitlistAvailableEmail } from '../lib/mailer';

type Payload = { sender: { name: string; email: string }; htmlContent: string };

describe('marca nos e-mails', () => {
  const realFetch = globalThis.fetch;
  const realEnv = { ...process.env };
  let sent: Payload[] = [];

  before(() => {
    // Nada sai de verdade: o envio é trocado por esta função.
    process.env.BREVO_API_KEY = 'teste';
    process.env.EMAIL_FROM_ADDRESS = 'nao-responda@exemplo.test';
    process.env.EMAIL_FROM_NAME = 'Slotta';
    globalThis.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
      sent.push(JSON.parse(String(init?.body)));
      return new Response('{}', { status: 201 });
    }) as typeof fetch;
  });

  after(() => {
    globalThis.fetch = realFetch;
    process.env = realEnv;
  });

  it('sends customer emails with the company brand and the same address', async () => {
    sent = [];
    const base = { customerName: 'Cliente', companyName: 'Ana & Cia', serviceName: 'Design', date: '2026-12-02' };
    await sendReviewRequestEmail('c@exemplo.test', { ...base, reviewUrl: 'https://exemplo.test' });
    await sendWaitlistAvailableEmail('c@exemplo.test', { ...base, bookingUrl: 'https://exemplo.test' });
    await sendAppointmentCancelledEmail('c@exemplo.test', { ...base, startTime: '09:00', reason: 'Imprevisto', bookingUrl: 'https://exemplo.test' });

    assert.equal(sent.length, 3);
    for (const email of sent) {
      assert.deepEqual(email.sender, { name: 'Ana & Cia', email: 'nao-responda@exemplo.test' });
      assert.match(email.htmlContent, /Ana &amp; Cia<\/p>/);
      assert.equal((email.htmlContent.match(/Slotta/g) ?? []).length, 1);
      assert.match(email.htmlContent, /Agendamento online por Slotta/);
    }
  });

  it('keeps owner emails as Slotta', async () => {
    sent = [];
    await sendNewAppointmentEmail('dona@exemplo.test', { customerName: 'Cliente', serviceName: 'Design', date: '02/12/2026', startTime: '09:00', panelUrl: 'https://exemplo.test/admin' });
    assert.equal(sent[0].sender.name, 'Slotta');
    assert.match(sent[0].htmlContent, />Slotta<\/p>/);
  });
});
