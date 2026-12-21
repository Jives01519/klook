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
  trial:    'border-teal-200 bg-teal-50 text-teal-800',
  normal:   'border-orange-200 bg-orange-50 text-orange-800',
  silver:   'border-slate-200 bg-slate-100 text-slate-700',
  gold:     'border-amber-200 bg-amber-50 text-amber-800',
  platinum: 'border-violet-200 bg-violet-50 text-violet-800',
  diamond:  'border-sky-200 bg-sky-50 text-sky-800',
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
    <Badge className={cn('font-bold shadow-none inline-flex items-center', bg, sizing, className)}>
      <img src={img} alt={`${level} badge`} className={cn(imgSize, 'object-contain drop-shadow')} />
      {MEMBERSHIP_LABELS[level]}
    </Badge>
  );
}

export default MembershipBadge;