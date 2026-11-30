import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="mt-10 text-center text-sm text-slate-400">
      <p>
        © {new Date().getFullYear()} Slotta ·{' '}
        <Link href="/privacidade" className="underline underline-offset-4 hover:text-cyan-200">Política de Privacidade</Link>
      </p>
      <p className="mt-1 text-xs">Slotta é um produto de 66.202.438 ROGERIO SILVA CRUZ · CNPJ 66.202.438/0001-60 · Ubá/MG</p>
    </footer>
  );
}
