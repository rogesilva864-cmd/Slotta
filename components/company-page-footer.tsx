/** Assinatura discreta no fim das páginas da empresa. */
export function CompanyPageFooter({ slug }: { slug: string }) {
  return (
    <footer className="pub-muted mt-10 pb-4 text-center text-xs">
      Agendamento online por{' '}
      <a href={`/?ref=agendar-${slug}`} target="_blank" rel="noopener" className="underline-offset-2 hover:underline">
        Slotta
      </a>
    </footer>
  );
}
