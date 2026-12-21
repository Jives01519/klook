import type { ReactNode } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ChevronDown, CircleUserRound } from 'lucide-react';
import LanguageSelector from '@/components/LanguageSelector';
import KlookLogo from '@/components/KlookLogo';
import type { User } from '@/types/membership';

interface KlookHeaderProps {
  user?: User | null;
  leading?: ReactNode;
}

export default function KlookHeader({ user, leading }: KlookHeaderProps) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-klook-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {leading}
          <KlookLogo imageClassName="h-10 sm:h-11" />
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <LanguageSelector />
          <label className="relative flex items-center gap-1 text-xs font-semibold text-slate-700">
            <select aria-label="Currency" defaultValue="USD" className="appearance-none bg-transparent py-2 pr-4 outline-none">
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="JPY">JPY</option>
              <option value="SGD">SGD</option>
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-0 h-3.5 w-3.5" />
          </label>
          {user ? (
            <button
              aria-label="Open profile"
              onClick={() => navigate('/dashboard/profile')}
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-klook-line bg-slate-50 text-slate-600 transition hover:border-orange-300 hover:text-primary"
            >
              {user.avatar ? (
                <img src={user.avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                <CircleUserRound aria-hidden="true" className="h-7 w-7" />
              )}
            </button>
          ) : (
            <Link to="/signin" aria-label="Sign in" className="flex h-10 w-10 items-center justify-center rounded-full border border-klook-line bg-white text-slate-600 transition hover:border-orange-300 hover:text-primary">
              <CircleUserRound aria-hidden="true" className="h-7 w-7" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
