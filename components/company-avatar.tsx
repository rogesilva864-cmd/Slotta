import { companyInitials } from '@/lib/initials';

/** Foto/logo da empresa ou, sem foto, um círculo com as iniciais do nome. */
export function CompanyAvatar({ name, logo, className = '' }: { name: string; logo?: string | null; className?: string }) {
  if (logo) {
    return <img src={logo} alt={`Foto de ${name}`} className={`company-avatar object-cover ${className}`} />;
  }

  return (
    <span aria-hidden className={`company-avatar company-avatar-initials ${className}`}>
      {companyInitials(name)}
    </span>
  );
}
