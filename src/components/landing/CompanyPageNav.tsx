import { Link, useLocation } from 'react-router-dom';
import KlookLogo from '@/components/KlookLogo';

const pages = [
  { label: 'About Klook', href: '/about' },
  { label: 'Partner with us', href: '/partner' },
  { label: 'Newsroom', href: '/newsroom' },
];

export default function CompanyPageNav() {
  const { pathname } = useLocation();

  return (
    <nav aria-label="Company pages" className="border-b border-klook-line bg-white">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 py-3 sm:min-h-[82px] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <KlookLogo imageClassName="h-10 sm:h-11" />
        <div className="flex min-w-0 gap-6 overflow-x-auto sm:gap-10">
          {pages.map(({ label, href }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                to={href}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 border-b-[3px] py-3 text-sm font-bold transition sm:py-5 sm:text-base ${
                  active ? 'border-primary text-primary' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
