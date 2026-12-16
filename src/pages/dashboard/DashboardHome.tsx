import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import LandingFooter from '@/components/landing/LandingFooter';
import analyticsGlobe from '@/assets/analytics-globe.png';
import { useAuth } from '@/context/AuthContext';
import { getRegistrationBonus, fetchRegistrationBonusFromCloud, subscribeRegistrationBonus } from '@/lib/userStore';
import logoAmazon from '@/assets/logo-amazon.png';
import logoEbay from '@/assets/logo-ebay.png';
import logoShein from '@/assets/logo-shein.png';
import logoTemu from '@/assets/logo-temu.png';
import logoWalmart from '@/assets/logo-walmart.png';
import { Headset, Activity, ShieldCheck, Info, HelpCircle, FileCheck, X, Gift, Star, TrendingUp, TrendingDown, Users, ShoppingBag, DollarSign, ThumbsUp, BarChart3, Eye } from 'lucide-react';
import SupportModal from '@/components/SupportModal';
import { supabase } from '@/integrations/supabase/client';
import { MembershipBadge } from '@/components/MembershipBadge';

const partnerShopsData = [
  { name: 'Amazon', logo: logoAmazon, baseRating: 4.8, baseReviews: 2100000, baseSales: 937000 },
  { name: 'eBay', logo: logoEbay, baseRating: 4.6, baseReviews: 1800000, baseSales: 654000 },
  { name: 'Shein', logo: logoShein, baseRating: 4.5, baseReviews: 980000, baseSales: 412000 },
  { name: 'Temu', logo: logoTemu, baseRating: 4.3, baseReviews: 1200000, baseSales: 528000 },
  { name: 'Walmart', logo: logoWalmart, baseRating: 4.7, baseReviews: 1500000, baseSales: 783000 },
];

const quickActions = [
  { label: 'Services', icon: Headset, action: 'open-support' as const },
  { label: 'Activities', icon: Activity, action: 'navigate-activities' as const },
  { label: 'Certificate', icon: ShieldCheck, action: 'navigate-certificate' as const },
  { label: 'About', icon: Info, action: 'navigate-about' as const },
  { label: 'T&C', icon: FileCheck, action: 'navigate-terms' as const },
  { label: 'FAQ', icon: HelpCircle, action: 'navigate-faq' as const },
];

export default function DashboardHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [supportOpen, setSupportOpen] = useState(false);
  const [showBonusPopup, setShowBonusPopup] = useState(false);
  const [bonus, setBonus] = useState(getRegistrationBonus);
  const [announcements, setAnnouncements] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const loadAnnouncements = async () => {
      const { data, error } = await supabase
        .from('content_items')
        .select('message')
        .eq('type', 'announcement')
        .eq('active', true)
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Unable to load announcements:', error);
        return;
      }
      if (active) setAnnouncements((data || []).map(item => item.message));
    };
    void loadAnnouncements();
    const channel = supabase
      .channel(`dashboard-announcements-${user?.id || 'guest'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'content_items' }, () => {
        void loadAnnouncements();
      })
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    fetchRegistrationBonusFromCloud()
      .then(value => { if (active) setBonus(value); })
      .catch(error => console.error('Unable to load registration bonus:', error));
    const unsubscribe = subscribeRegistrationBonus(value => setBonus(value));
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    const isFirstLogin = localStorage.getItem('dm_first_login');
    if (isFirstLogin === 'true') {
      setShowBonusPopup(true);
      localStorage.removeItem('dm_first_login');
      const timer = setTimeout(() => setShowBonusPopup(false), 10000);
      return () => clearTimeout(timer);
    }
  }, []);
  const [shopStats, setShopStats] = useState(() =>
    partnerShopsData.map(s => ({
      ...s,
      rating: s.baseRating,
      reviews: s.baseReviews,
      sales: s.baseSales,
      ratingTrend: 0,
      salesTrend: 0,
    }))
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setShopStats(prev =>
        prev.map(shop => {
          const ratingDelta = (Math.random() - 0.45) * 0.2;
          const newRating = Math.min(5, Math.max(3.5, shop.rating + ratingDelta));
          const salesDelta = Math.round((Math.random() - 0.4) * 15000);
          const newSales = Math.max(100000, shop.sales + salesDelta);
          return {
            ...shop,
            rating: Math.round(newRating * 10) / 10,
            ratingTrend: ratingDelta,
            sales: newSales,
            salesTrend: salesDelta,
            reviews: shop.reviews + Math.round(Math.random() * 500),
          };
        })
      );
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const [analytics, setAnalytics] = useState({
    activeUsers: 12847,
    totalOrders: 45230,
    revenue: 2378450,
    satisfaction: 94.2,
    pageViews: 89320,
    conversionRate: 3.7,
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setAnalytics(prev => ({
        activeUsers: Math.max(5000, prev.activeUsers + Math.round((Math.random() - 0.45) * 200)),
        totalOrders: prev.totalOrders + Math.round(Math.random() * 15),
        revenue: Math.max(1000000, prev.revenue + Math.round((Math.random() - 0.4) * 5000)),
        satisfaction: Math.min(99, Math.max(85, prev.satisfaction + (Math.random() - 0.45) * 0.5)),
        pageViews: prev.pageViews + Math.round(Math.random() * 80),
        conversionRate: Math.min(8, Math.max(2, prev.conversionRate + (Math.random() - 0.48) * 0.15)),
      }));
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  if (!user) return null;

  const formatCurrency = (n: number) => '$' + (n >= 1000000 ? (n / 1000000).toFixed(2) + 'M' : (n / 1000).toFixed(0) + 'K');
  const formatK = (n: number) => n >= 1000000 ? (n / 1000000).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(1) + 'K' : n.toString();

  const analyticsCards = [
    { label: 'Active Users', value: formatK(analytics.activeUsers), icon: Users, color: 'text-primary' },
    { label: 'Total Orders', value: formatK(analytics.totalOrders), icon: ShoppingBag, color: 'text-primary' },
    { label: 'Revenue', value: formatCurrency(analytics.revenue), icon: DollarSign, color: 'text-primary' },
    { label: 'Satisfaction', value: analytics.satisfaction.toFixed(1) + '%', icon: ThumbsUp, color: 'text-primary' },
    { label: 'Page Views', value: formatK(analytics.pageViews), icon: Eye, color: 'text-primary' },
    { label: 'Conversion', value: analytics.conversionRate.toFixed(1) + '%', icon: BarChart3, color: 'text-primary' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in w-full max-w-full overflow-hidden relative">
      {/* Registration Bonus Popup */}
      {showBonusPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-fade-in">
          <div className="relative bg-card border-2 border-primary rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 text-center space-y-4">
            <button
              onClick={() => setShowBonusPopup(false)}
              className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-5 w-5 stroke-[2.5]" />
            </button>
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Gift className="h-8 w-8 text-primary" />
              </div>
            </div>
            <h2 className="text-xl font-black text-foreground">Welcome Bonus! 🎉</h2>
            <p className="text-muted-foreground font-semibold text-sm">
              Congratulations! You've received a registration bonus of
            </p>
            <p className="text-4xl font-black text-primary">${bonus.amount.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground font-medium">
              This bonus has been added to your wallet balance.
            </p>
          </div>
        </div>
      )}

      {/* Welcome */}
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="font-display text-2xl font-bold">Welcome back, {user.name.split(' ')[0]}!</h1>
          <MembershipBadge level={user.membership} size="md" />
        </div>
        <p className="text-muted-foreground text-sm mt-1">Here's what's happening today</p>
      </div>

      {/* Marquee Announcement */}
      <div className="rounded-lg border bg-card overflow-hidden">
        <div className="flex items-center">
          <span className="bg-primary text-primary-foreground text-xs font-bold px-3 py-2 shrink-0 uppercase tracking-wider">
            Announcements
          </span>
          <div className="flex-1 overflow-hidden py-2 px-4">
            <div className="marquee-wrapper">
              <div className="marquee-content">
                {announcements.map((a, i) => (
                  <span key={i} className="text-sm text-foreground/80 mx-8 whitespace-nowrap">{a}</span>
                ))}
                {announcements.map((a, i) => (
                  <span key={`dup-${i}`} className="text-sm text-foreground/80 mx-8 whitespace-nowrap">{a}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Analytics Banner */}
      <div className="relative rounded-xl overflow-hidden mr-0 sm:mr-16">
        <img src={analyticsGlobe} alt="Live Analytics" className="w-full h-auto object-cover min-h-[280px] sm:min-h-[340px] animate-globe-glow" />
        <div className="absolute inset-0 bg-black/30 flex flex-col justify-center p-5 sm:p-8">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-white" />
              <p className="text-white font-bold text-base uppercase tracking-wider">Live Analytics</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-white/70 font-semibold">LIVE SESSION</span>
            </div>
          </div>
          <div className="grid grid-cols-3 md:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-4">
            {analyticsCards.map((card) => (
              <div key={card.label} className="rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 p-2 sm:p-4 text-center hover:bg-white/20 transition-all">
                <card.icon className="h-4 w-4 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2 text-white" />
                <p className="text-base sm:text-xl font-black text-white transition-all duration-500">{card.value}</p>
                <p className="text-[9px] sm:text-[11px] text-white/70 font-medium mt-0.5 sm:mt-1">{card.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Partner Shops Dashboard */}
      <div className="rounded-xl border-2 border-primary/30 bg-[hsl(var(--primary)/0.05)] p-4 sm:p-6 mr-0 sm:mr-16 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <p className="text-primary font-bold text-sm uppercase tracking-wider">Partner Shops — Live Stats</p>
          <span className="text-[10px] text-muted-foreground animate-pulse">● LIVE</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {shopStats.map((shop) => {
            const formatNum = (n: number) => n >= 1000000 ? (n / 1000000).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(0) + 'K' : n.toString();
            return (
              <div key={shop.name} className="rounded-xl border bg-card p-3 sm:p-4 hover:shadow-lg transition-all cursor-pointer group">
                <div className="flex items-center gap-3 mb-2 sm:mb-3">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-lg overflow-hidden shrink-0 group-hover:scale-110 transition-transform">
                    <img src={shop.logo} alt={shop.name} className="h-full w-full object-cover" loading="lazy" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-foreground leading-tight">{shop.name}</h4>
                    <span className="text-[10px] text-muted-foreground">{formatNum(shop.reviews)} reviews</span>
                  </div>
                  <div className="flex items-center gap-1 sm:hidden">
                    <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                    <span className="text-base font-black text-foreground">{shop.rating.toFixed(1)}</span>
                    {shop.ratingTrend >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5 text-green-500" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5 text-red-500" />
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between sm:block sm:space-y-2">
                  <div className="hidden sm:flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                      <span className="text-lg font-black text-foreground transition-all duration-500">{shop.rating.toFixed(1)}</span>
                    </div>
                    {shop.ratingTrend >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-500" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-muted-foreground">Sales</span>
                    <span className="font-semibold text-foreground">${formatNum(shop.sales)}</span>
                    <span className={`text-[10px] font-bold ${shop.salesTrend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {shop.salesTrend >= 0 ? '↑' : '↓'}
                    </span>
                  </div>
                  <div className="w-20 sm:w-full bg-muted rounded-full h-1.5">
                    <div
                      className="bg-primary h-1.5 rounded-full transition-all duration-1000"
                      style={{ width: `${(shop.rating / 5) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="rounded-xl border bg-card p-3 mr-0 sm:mr-16">
        <div className="grid grid-cols-6 gap-1 sm:gap-3">
          {quickActions.map((item) => (
            <button
              key={item.label}
              onClick={() => {
                if (item.action === 'open-support') setSupportOpen(true);
                if (item.action === 'navigate-activities') navigate('/dashboard/activities');
                if (item.action === 'navigate-terms') navigate('/dashboard/terms');
                if (item.action === 'navigate-faq') navigate('/dashboard/faq');
                if (item.action === 'navigate-about') navigate('/dashboard/about');
                if (item.action === 'navigate-certificate') navigate('/dashboard/certificate');
              }}
              className="flex flex-col items-center justify-center gap-1.5 rounded-lg border bg-muted/30 py-3 px-1 hover:bg-accent/50 transition-colors cursor-pointer"
            >
              <item.icon className="h-5 w-5 text-primary" />
              <span className="text-[10px] sm:text-xs font-medium text-foreground truncate w-full text-center">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="w-full min-w-0">
        <LandingFooter />
      </div>

      <SupportModal open={supportOpen} onOpenChange={setSupportOpen} />
    </div>
  );
}
