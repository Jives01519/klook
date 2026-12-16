import { ArrowLeft, TrendingUp, Users, CalendarCheck, Award, ChevronRight, ArrowUpCircle, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useActivity } from '@/context/ActivityContext';
import { useAuth } from '@/context/AuthContext';
import { addTransaction } from '@/lib/transactionStore';
import { MEMBERSHIP_DEPOSITS, getNextLevels, getUpgradeTarget, addUpgradeRequest, getUpgradeRequests } from '@/lib/upgradeStore';
import { MEMBERSHIP_LABELS, type MembershipLevel } from '@/types/membership';
import { toast } from 'sonner';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

import badgeNormal from '@/assets/badge-normal.png';
import badgeSilver from '@/assets/badge-silver.png';
import badgeGold from '@/assets/badge-gold.png';
import badgePlatinum from '@/assets/badge-platinum.png';
import badgeDiamond from '@/assets/badge-diamond.png';
import checkinProgramImg from '@/assets/checkin-program.png';
import membershipChartImg from '@/assets/membership-chart.png';
import depositBonusPoster from '@/assets/deposit-bonus-poster.png';

const levelConfig: Record<string, { img: string; border: string; btnBg: string; btnText: string; btnBorder: string }> = {
  Normal: {
    img: badgeNormal,
    border: 'border-slate-500/40',
    btnBg: 'bg-gradient-to-r from-slate-600 to-slate-700', btnText: 'text-white', btnBorder: 'border-slate-400/50',
  },
  Silver: {
    img: badgeSilver,
    border: 'border-slate-300/50',
    btnBg: 'bg-gradient-to-r from-slate-300 to-slate-500', btnText: 'text-slate-900', btnBorder: 'border-slate-200/60',
  },
  Gold: {
    img: badgeGold,
    border: 'border-amber-500/50',
    btnBg: 'bg-gradient-to-r from-yellow-400 to-amber-600', btnText: 'text-white', btnBorder: 'border-amber-300/60',
  },
  Platinum: {
    img: badgePlatinum,
    border: 'border-fuchsia-500/40',
    btnBg: 'bg-gradient-to-r from-purple-500 to-fuchsia-600', btnText: 'text-white', btnBorder: 'border-fuchsia-300/60',
  },
  Diamond: {
    img: badgeDiamond,
    border: 'border-cyan-400/50',
    btnBg: 'bg-gradient-to-r from-cyan-300 to-sky-500', btnText: 'text-slate-900', btnBorder: 'border-cyan-200/60',
  },
};

export default function ActivityInfo() {
  const navigate = useNavigate();
  const { data } = useActivity();
  const { user } = useAuth();

  const currentLevel = user?.membership || 'normal';
  const levelKey = currentLevel.toLowerCase() as MembershipLevel;

  const handleUpgrade = (targetLevelLabel: string) => {
    if (!user) return;
    const targetLevel = targetLevelLabel.toLowerCase() as MembershipLevel;
    
    // Check if already requested
    const existing = getUpgradeRequests().find(r => r.userId === user.id && r.targetLevel === targetLevel && r.status === 'pending');
    if (existing) {
      toast.error('You already have a pending upgrade request for this level.');
      return;
    }

    // Create upgrade transaction request
    const deposit = MEMBERSHIP_DEPOSITS[targetLevel];
    addTransaction({
      id: Date.now().toString(),
      userId: user.id,
      userName: user.name,
      type: 'upgrade',
      crypto: 'Upgrade',
      amount: deposit,
      status: 'pending',
      tracking: '',
      date: new Date().toISOString().split('T')[0],
      txHash: '',
      upgradeTo: MEMBERSHIP_LABELS[targetLevel],
    });

    addUpgradeRequest({
      id: Date.now().toString(),
      userId: user.id,
      userName: user.name,
      currentLevel: levelKey,
      targetLevel,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    });

    toast.success(`Upgrade request to ${MEMBERSHIP_LABELS[targetLevel]} submitted! Awaiting admin approval.`);
  };
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-primary to-primary/70 p-8 text-primary-foreground shadow-lg">
        <div className="flex items-center gap-4 mb-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')} className="text-primary-foreground hover:bg-primary-foreground/10 h-11 w-11">
            <ArrowLeft className="h-6 w-6" strokeWidth={2.5} />
          </Button>
          <h1 className="font-display text-2xl font-black tracking-tight">Activities</h1>
        </div>
        <p className="text-sm text-primary-foreground/80 ml-[60px] font-medium">Earnings & Membership Information</p>
      </div>

      <Accordion type="single" collapsible className="space-y-4" defaultValue={undefined}>
        {/* Check In Program */}
        <AccordionItem value="checkin" className="rounded-2xl border-2 bg-card px-6 shadow-md">
          <AccordionTrigger className="py-6 hover:no-underline">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <CalendarCheck className="h-6 w-6 text-primary" strokeWidth={2.5} />
              </div>
              <div className="text-left">
                <p className="font-display font-black text-base uppercase tracking-wider">Check In Program</p>
                <p className="text-sm text-muted-foreground font-medium mt-0.5">Earn rewards for consecutive check-ins</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="flex justify-center">
              <img src={checkinProgramImg} alt="Check In Program" loading="eager" decoding="async" className="w-full max-w-lg rounded-2xl shadow-lg" />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Membership Level Chart */}
        <AccordionItem value="membership" className="rounded-2xl border-2 bg-card px-6 shadow-md">
          <AccordionTrigger className="py-6 hover:no-underline">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-primary" strokeWidth={2.5} />
              </div>
              <div className="text-left">
                <p className="font-display font-black text-base uppercase tracking-wider">Membership Level Chart</p>
                <p className="text-sm text-muted-foreground font-medium mt-0.5">Benefits and requirements for each level</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="flex justify-center">
              <img src={membershipChartImg} alt="Membership Level Chart" loading="eager" decoding="async" className="w-full max-w-lg rounded-2xl shadow-lg" />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Deposit Bonuses */}
        <AccordionItem value="deposit-bonus" className="rounded-2xl border-2 bg-card px-6 shadow-md">
          <AccordionTrigger className="py-6 hover:no-underline">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Gift className="h-6 w-6 text-primary" strokeWidth={2.5} />
              </div>
              <div className="text-left">
                <p className="font-display font-black text-base uppercase tracking-wider">Deposit Bonuses</p>
                <p className="text-sm text-muted-foreground font-medium mt-0.5">The more you deposit, the more you earn</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="flex justify-center">
              <img src={depositBonusPoster} alt="Deposit Bonuses" loading="lazy" decoding="async" className="w-full max-w-lg rounded-2xl shadow-lg" />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Employee Levels */}
        <AccordionItem value="employee" className="rounded-2xl border-2 bg-card px-6 shadow-md">
          <AccordionTrigger className="py-6 hover:no-underline">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" strokeWidth={2.5} />
              </div>
              <div className="text-left">
                <p className="font-display font-black text-base uppercase tracking-wider">Membership Levels</p>
                <p className="text-sm text-muted-foreground font-medium mt-0.5">Full access details for each membership level</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
             <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.employeeLevels.map(lvl => {
                const cfg = levelConfig[lvl.level] || levelConfig.Normal;
                const stats = data.membershipData.find(m => m.level === lvl.level);
                return (
                  <div key={lvl.level} className={`relative overflow-hidden rounded-2xl border-2 ${cfg.border} p-6 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 bg-gradient-to-br from-[hsl(220,30%,10%)] via-[hsl(225,28%,13%)] to-[hsl(220,30%,8%)] shadow-xl`}>
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.06),_transparent_60%)] pointer-events-none" />
                    <div className="absolute top-3 right-3 text-[10px] font-bold tracking-[0.2em] text-white/30 uppercase">Tier</div>
                    <div className="relative flex flex-col items-center text-center mb-5">
                      <div className="relative mb-3 flex items-center justify-center">
                        <img
                          src={cfg.img}
                          alt={`${lvl.level} badge`}
                          className="relative h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)]"
                        />
                      </div>
                      <h4 className="font-display font-black text-xl text-white tracking-wider uppercase">{lvl.level}</h4>
                      <div className="mt-1 h-px w-12 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                    </div>
                    {stats && (
                      <div className="relative grid grid-cols-3 gap-2 mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-3 backdrop-blur-sm">
                        <div className="text-center">
                          <p className="text-[9px] font-bold tracking-widest text-white/40 uppercase mb-1">Deposit</p>
                          <p className="text-sm font-black text-white">{stats.deposit}</p>
                        </div>
                        <div className="text-center border-x border-white/10">
                          <p className="text-[9px] font-bold tracking-widest text-white/40 uppercase mb-1">Tasks</p>
                          <p className="text-sm font-black text-white">{stats.dailyTasks}<span className="text-white/40 font-bold">/day</span></p>
                        </div>
                        <div className="text-center">
                          <p className="text-[9px] font-bold tracking-widest text-white/40 uppercase mb-1">Profit</p>
                          <p className="text-sm font-black text-white">{stats.commission}</p>
                        </div>
                      </div>
                    )}
                    <ul className="relative space-y-3 mb-5">
                      {lvl.perks.map(p => (
                        <li key={p} className="text-sm text-white/75 flex items-start gap-2.5 font-medium leading-relaxed">
                          <span className="text-white/40 mt-1 text-xs">◆</span>
                          {p}
                        </li>
                      ))}
                    </ul>
                    {lvl.level.toLowerCase() !== currentLevel.toLowerCase() && (
                      <Button
                        size="sm"
                        className={`relative w-full font-bold uppercase tracking-wider text-xs py-5 ${cfg.btnBg} ${cfg.btnText} hover:opacity-90 hover:shadow-lg border ${cfg.btnBorder} rounded-lg shadow-md`}
                        onClick={() => handleUpgrade(lvl.level)}
                      >
                        Upgrade to {lvl.level}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
