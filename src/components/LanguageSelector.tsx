import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import GB from 'country-flag-icons/react/3x2/GB';
import DE from 'country-flag-icons/react/3x2/DE';
import FR from 'country-flag-icons/react/3x2/FR';
import NL from 'country-flag-icons/react/3x2/NL';
import ES from 'country-flag-icons/react/3x2/ES';
import SA from 'country-flag-icons/react/3x2/SA';
import CN from 'country-flag-icons/react/3x2/CN';

const languages = [
  { code: 'en', label: 'English', country: 'GB', Flag: GB },
  { code: 'de', label: 'Deutsch', country: 'DE', Flag: DE },
  { code: 'fr', label: 'Français', country: 'FR', Flag: FR },
  { code: 'nl', label: 'Nederlands', country: 'NL', Flag: NL },
  { code: 'es', label: 'Español', country: 'ES', Flag: ES },
  { code: 'ar', label: 'العربية', country: 'SA', Flag: SA },
  { code: 'zh', label: '中文', country: 'CN', Flag: CN },
];

interface LanguageSelectorProps {
  variant?: 'light' | 'dark';
}

export default function LanguageSelector({ variant = 'dark' }: LanguageSelectorProps) {
  const { i18n } = useTranslation();
  const currentLang = languages.find(l => l.code === i18n.language?.split('-')[0]) || languages[0];
  const CurrentFlag = currentLang.Flag;

  const handleChange = (code: string) => {
    i18n.changeLanguage(code);
    // Set dir attribute for RTL languages
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
            variant === 'light'
              ? 'text-white/80 hover:text-white'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <CurrentFlag title={currentLang.country} className="h-3.5 w-5 rounded-sm object-cover shadow-sm" />
          <span>{currentLang.code === 'en' ? 'EN(US)' : currentLang.label}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        {languages.map(({ Flag, ...lang }) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleChange(lang.code)}
            className={`flex items-center gap-2 cursor-pointer ${
              currentLang.code === lang.code ? 'bg-accent font-bold' : ''
            }`}
          >
            <Flag title={lang.country} className="h-3.5 w-5 rounded-sm object-cover shadow-sm" />
            <span className="text-sm">{lang.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
