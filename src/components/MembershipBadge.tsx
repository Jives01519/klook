import { Badge } from '@/components/ui/badge';
import { MEMBERSHIP_LABELS, type MembershipLevel } from '@/types/membership';
import { cn } from '@/lib/utils';
import badgeNormal from '@/assets/badge-normal.png';
import badgeSilver from '@/assets/badge-silver.png';
import badgeGold from '@/assets/badge-gold.png';
import badgePlatinum from '@/assets/badge-platinum.png';
import badgeDiamond from '@/assets/badge-diamond.png';

const BADGE_IMG: Record<MembershipLevel, string> = {
  trial: badgeNormal,
  normal: badgeNormal,
  silver: badgeSilver,
  gold: badgeGold,
  platinum: badgePlatinum,
  diamond: badgeDiamond,
};

const BG: Record<MembershipLevel, string> = {
  trial:    'bg-gradient-to-r from-teal-600 to-cyan-700',
  normal:   'bg-gradient-to-r from-slate-700 to-slate-800',
  silver:   'bg-gradient-to-r from-slate-500 to-slate-700',
  gold:     'bg-gradient-to-r from-amber-600 to-yellow-700',
  platinum: 'bg-gradient-to-r from-purple-600 to-fuchsia-700',
  diamond:  'bg-gradient-to-r from-sky-500 to-blue-700',
};

interface Props {
  level: MembershipLevel;
  size?: 'sm' | 'md';
  className?: string;
}

export function MembershipBadge({ level, size = 'sm', className }: Props) {
  const img = BADGE_IMG[level] || BADGE_IMG.normal;
  const bg = BG[level] || BG.normal;
  const sizing = size === 'md' ? 'text-xs px-3 py-1 gap-1.5' : 'text-[10px] px-2 py-0.5 gap-1';
  const imgSize = size === 'md' ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <Badge className={cn('border-transparent text-white font-bold shadow-md inline-flex items-center', bg, sizing, className)}>
      <img src={img} alt={`${level} badge`} className={cn(imgSize, 'object-contain drop-shadow')} />
      {MEMBERSHIP_LABELS[level]}
    </Badge>
  );
}

export default MembershipBadge;