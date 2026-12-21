import { Link } from 'react-router-dom';

interface KlookLogoProps {
  className?: string;
  imageClassName?: string;
}

export default function KlookLogo({ className = '', imageClassName = '' }: KlookLogoProps) {
  return (
    <Link to="/" aria-label="Klook home" className={`inline-flex shrink-0 items-center ${className}`}>
      <img src="/klook-logo.png" alt="Klook" className={`h-10 w-auto object-contain ${imageClassName}`} />
    </Link>
  );
}
