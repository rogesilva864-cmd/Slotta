'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CompanyAvatar } from '@/components/company-avatar';
import { PublicShell } from '@/components/public-shell';
import { ThemePicker } from '@/components/theme-picker';
import { readSavedTheme, rememberTheme } from '@/lib/saved-theme';
import { squareJpeg } from '@/lib/square-jpeg';
import { NEW_COMPANY_THEME } from '@/lib/theme';
import { TRIAL_DAYS } from '@/lib/trial';

type ServiceDraft = {
  name: string;
  description: string;
  price: string;
  durationMinutes: string;
};

const initialService: ServiceDraft = {
  name: '',
  description: '',
  price: '0',
  durationMinutes: '30',
};

/** "Estúdio da Ana" → "estudio-da-ana" */
function toPageAddress(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

export default function CompanyRegisterPage() {
  const [companyName, setCompanyName] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [slug, setSlug] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [services, setServices] = useState<ServiceDraft[]>([initialService]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logo, setLogo] = useState<string | null>(null);
  const [logoError, setLogoError] = useState('');
  const logoInput = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useState({ color: NEW_COMPANY_THEME.themeColor, mode: NEW_COMPANY_THEME.themeMode });

  // Se a pessoa já salvou uma cor neste navegador (no painel ou aqui), a página abre com ela.
  useEffect(() => {
    const saved = readSavedTheme();
    if (saved) setTheme(saved);
  }, []);

  const pickLogo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setLogoError('');
    try {
      if (!file.type.startsWith('image/')) throw new Error();
      setLogo(await squareJpeg(file));
    } catch {
      setLogoError('Não consegui abrir essa imagem. Escolha outra foto.');
    }
  };

  const updateService = (index: number, field: keyof ServiceDraft, value: string) => {
    setServices((current) =>
      current.map((service, serviceIndex) =>
        serviceIndex === index ? { ...service, [field]: value } : service
      )
    );
  };

  const addService = () => {
    setServices((current) => [...current, { ...initialService }]);
  };

  const removeService = (index: number) => {
    setServices((current) => current.filter((_, serviceIndex) => serviceIndex !== index));
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          companyEmail,
          companyPhone,
          companyDescription,
          slug,
          adminName,
          adminEmail,
          password,
          logo,
          themeColor: theme.color,
          themeMode: theme.mode,
          services: services.map((service) => ({
            name: service.name,
            description: service.description,
            price: Number(service.price),
            durationMinutes: Number(service.durationMinutes),
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Não foi possível cadastrar a empresa.');
        setIsSubmitting(false);
        return;
      }

      rememberTheme(theme);
      // O cadastro já cria a sessão; o carregamento completo garante que o painel
      // receba o cookie. O botão continua desativado até a página trocar.
      window.location.assign('/admin');
    } catch {
      setError('Não foi possível conectar com o servidor.');
      setIsSubmitting(false);
    }
  }

  return (
    <PublicShell color={theme.color} mode={theme.mode}>
    <main className="min-h-screen px-4 py-6 md:py-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex items-center justify-between gap-4">
          <Link href="/" className="pub-accent text-2xl font-extrabold tracking-tight">Slotta</Link>
          <Link href="/" className="pub-link text-sm">Voltar ao início</Link>
        </div>

        <div className="card p-5 md:p-8">
          <div className="mb-6">
            <h1 className="text-balance text-3xl font-bold">Crie sua página de agendamento</h1>
            <p className="pub-ok mt-2 text-sm font-semibold">{TRIAL_DAYS} dias grátis para testar, sem precisar de cartão de crédito.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <section className="pub-panel rounded-2xl p-4 md:p-6" aria-labelledby="perfil-titulo">
              <h2 id="perfil-titulo" className="text-xl font-semibold">Seu perfil</h2>
              <p className="pub-muted mt-1 text-sm">É assim que suas clientes vão ver você. Tudo pode ser trocado depois no painel.</p>

              <div className="mt-5 grid gap-6 md:grid-cols-2">
                <div className="space-y-5">
                  <div className="flex items-center gap-4">
                    <CompanyAvatar name={companyName.trim() || 'Seu nome'} logo={logo} className="h-20 w-20 text-2xl" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        Sua foto ou logo <span className="pub-muted font-normal">(opcional)</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" className="btn-secondary px-4 py-2 text-sm" onClick={() => logoInput.current?.click()}>
                          {logo ? 'Trocar foto' : 'Escolher foto'}
                        </button>
                        {logo ? (
                          <button type="button" className="btn-secondary px-4 py-2 text-sm" onClick={() => setLogo(null)}>
                            Remover
                          </button>
                        ) : null}
                      </div>
                      <input ref={logoInput} type="file" accept="image/*" className="hidden" onChange={pickLogo} aria-label="Sua foto ou logo" />
                    </div>
                  </div>
                  {logoError ? <p role="alert" className="pub-error text-sm">{logoError}</p> : null}

                  <label className="field">
                    <span>Nome que aparece na página</span>
                    <input value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="Seu nome ou o nome do seu negócio" minLength={2} required />
                  </label>

                  <div>
                    <ThemePicker color={theme.color} mode={theme.mode} onChange={setTheme} />
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium">Prévia da sua página</p>
                  <div className="card mt-3 p-5 text-center" data-testid="signup-preview">
                    <CompanyAvatar name={companyName.trim() || 'Seu nome'} logo={logo} className="h-24 w-24 text-3xl" />
                    <p className="mt-3 text-balance break-words text-2xl font-bold leading-tight">{companyName.trim() || 'Seu nome'}</p>
                    <p className="pub-accent mt-1 font-semibold">Agende seu horário</p>
                    {companyDescription.trim() ? <p className="pub-muted mt-2 break-words text-sm">{companyDescription}</p> : null}
                    <div className="pub-notice mt-4 flex items-center justify-between gap-3 rounded-xl p-3 text-left">
                      <span className="min-w-0 break-words font-semibold">{services[0]?.name.trim() || 'Seu serviço'}</span>
                      <span className="pub-accent shrink-0 font-bold">
                        R$ {(Number(services[0]?.price) || 0).toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                    <span className="btn-primary mt-3 w-full text-sm">Confirmar agendamento</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid gap-4 md:grid-cols-2">
              <label className="field">
                <span>E-mail da empresa</span>
                <input type="email" value={companyEmail} onChange={(event) => setCompanyEmail(event.target.value)} required />
              </label>

              <label className="field">
                <span>Telefone</span>
                <input value={companyPhone} onChange={(event) => setCompanyPhone(event.target.value)} />
              </label>

              <label className="field">
                <span>Endereço da sua página</span>
                <input value={slug} onChange={(event) => setSlug(toPageAddress(event.target.value))} placeholder="studio-ana" autoCapitalize="none" minLength={2} required />
                <span className="pub-muted break-all text-xs font-normal">
                  Suas clientes vão acessar: slotta.velyxon.com.br/agendar/{slug || 'studio-ana'}
                </span>
              </label>
            </section>

            <label className="field">
              <span>Descrição que aparece na página <span className="pub-muted font-normal">(opcional)</span></span>
              <textarea rows={3} maxLength={500} value={companyDescription} onChange={(event) => setCompanyDescription(event.target.value)} />
            </label>

            <section className="grid gap-4 md:grid-cols-2">
              <label className="field">
                <span>Nome do responsável</span>
                <input value={adminName} onChange={(event) => setAdminName(event.target.value)} required />
              </label>

              <label className="field">
                <span>E-mail do responsável</span>
                <input type="email" value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} required />
              </label>
            </section>

            <label className="field">
              <span>Senha de acesso</span>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required />
            </label>

            <div className="pub-panel rounded-2xl p-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Serviços</h2>
                <button type="button" onClick={addService} className="btn-secondary text-sm">+ Adicionar</button>
              </div>

              <div className="space-y-4">
                {services.map((service, index) => (
                  <div key={index} className="card p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-medium">Serviço {index + 1}</p>
                      {services.length > 1 ? (
                        <button type="button" onClick={() => removeService(index)} className="pub-error text-sm hover:underline">
                          Remover
                        </button>
                      ) : null}
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="field">
                        <span>Nome</span>
                        <input value={service.name} onChange={(event) => updateService(index, 'name', event.target.value)} required />
                      </label>

                      <label className="field">
                        <span>Preço</span>
                        <input type="number" min="0" step="0.01" value={service.price} onChange={(event) => updateService(index, 'price', event.target.value)} required />
                      </label>

                      <label className="field md:col-span-2">
                        <span>Descrição</span>
                        <textarea rows={2} value={service.description} onChange={(event) => updateService(index, 'description', event.target.value)} />
                      </label>

                      <label className="field">
                        <span>Duração (minutos)</span>
                        <input type="number" min="10" step="5" value={service.durationMinutes} onChange={(event) => updateService(index, 'durationMinutes', event.target.value)} required />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {error ? (
              <div role="alert" className="pub-notice-error rounded-2xl p-3 text-sm">{error}</div>
            ) : null}

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-70">
              {isSubmitting ? 'Criando sua página...' : 'Criar minha página'}
            </button>

            <p className="pub-muted text-center text-sm">
              Veja como tratamos seus dados na{' '}
              <a href="/privacidade" target="_blank" rel="noopener" className="pub-link">Política de Privacidade</a>.
            </p>
          </form>
        </div>
      </div>
    </main>
    </PublicShell>
  );
}
