import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { MEMBERSHIP_LIMITS, MEMBERSHIP_LABELS, type MembershipLevel } from '@/types/membership';
import { MembershipBadge } from '@/components/MembershipBadge';
import { toast } from 'sonner';
import { ArrowLeft, DollarSign, Wallet, Clock, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { addSubmission, getTodaySubmissions, getGroupSubmissions, getPendingProduct, setPendingProduct, clearPendingProduct, loadSubmissions, getTaskSetProfitRangeError, type PendingProduct } from '@/lib/submissionStore';
import { getUpgradeTarget } from '@/lib/upgradeStore';
import { fetchProfile, holdFundsForTask, releaseOnHoldFundsToBalance, creditReferrerCloud, type ProfileData } from '@/lib/profileStore';
import { supabase } from '@/integrations/supabase/client';
import { fetchUserTaskAssignment, upsertTaskAssignment, type TaskAssignmentRecord } from '@/lib/taskAssignmentStore';
import { generateWarehouseForLevelWithEdits, invalidateWarehouseEditsCache } from '@/pages/admin/ProductWarehouse';
import { deleteUserSubmissions } from '@/lib/submissionStore';
import { fetchPlatformClosed, subscribePlatformClosed } from '@/lib/platformStateStore';
import { fetchUserAssignments, fetchEventConfigs, isAssignmentPlayed, type EventAssignment, type EventConfig } from '@/lib/rewardsStore';
import './TaskSubmission.css';

const AUTO_RESET_BALANCE: Record<MembershipLevel, number> = {
  trial: 25,
  normal: 50,
  silver: 399,
  gold: 999,
  platinum: 3999,
  diamond: 7999,
};

// Get warehouse products for the user's assigned group - loads edits from DB
async function getAssignedProductsFromAssignment(assignment: TaskAssignmentRecord | null, membership: MembershipLevel) {
  if (!assignment?.group) return { products: [], group: '', premiumProduct: null };
  const match = assignment.group.match(/Day (\d+) ([AB])/i);
  if (!match) return { products: [], group: '', premiumProduct: null };
  const day = parseInt(match[1]);
  const group = match[2].toLowerCase() as 'a' | 'b';
  const warehouseDays = await generateWarehouseForLevelWithEdits(membership);
  const products = warehouseDays?.[day]?.[group];
  if (products && products.length > 0) {
    return { products, group: assignment.group, premiumProduct: assignment.premiumProduct };
  }
  return { products: [], group: assignment.group, premiumProduct: null };
}

const levelConfig: Record<MembershipLevel, { count: number; commission: number }> = {
  trial: { count: 25, commission: 0.5 },
  normal: { count: 30, commission: 0.5 },
  silver: { count: 35, commission: 0.75 },
  gold: { count: 40, commission: 1 },
  platinum: { count: 45, commission: 1.5 },
  diamond: { count: 50, commission: 2 },
};

const featuredHotels = [
  { name: 'Harbor View Hotel', location: 'Singapore', price: 95, rating: '4.6', reviews: '7k', image: 'photo-1571896349842-33c89424de2d' },
  { name: 'Grand Plaza Hotel', location: 'Tokyo', price: 120, rating: '4.8', reviews: '15k', image: 'photo-1542314831-068cd1dbfeeb' },
  { name: 'Royal Orchid Suites', location: 'Bangkok', price: 185, rating: '4.9', reviews: '13k', image: 'photo-1566073771259-6a8506099945' },
  { name: 'Sunset Boutique', location: 'Kyoto', price: 89.99, rating: '4.6', reviews: '7k', image: 'photo-1582719478250-c89cae4dc85b' },
  { name: 'Oceanview Resort', location: 'Bali', price: 145, rating: '4.7', reviews: '8k', image: 'photo-1540541338287-41700207dee6' },
  { name: 'City Lights Inn', location: 'Seoul', price: 75, rating: '4.4', reviews: '5k', image: 'photo-1590490360182-c33d57733427' },
  { name: 'Golden Sands', location: 'Dubai', price: 110, rating: '4.6', reviews: '8k', image: 'photo-1571896349842-33c89424de2d' },
  { name: 'Marina Bay Hotel', location: 'Singapore', price: 160, rating: '4.8', reviews: '11k', image: 'photo-1564501049412-61c2a3083791' },
];

export default function TaskSubmission() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Product submission dialog
  const [showProduct, setShowProduct] = useState(false);
  const [currentProductIndex, setCurrentProductIndex] = useState(0);
  const [userRating, setUserRating] = useState(0);
  const [userReview, setUserReview] = useState('');
  const [isSubmittingPending, setIsSubmittingPending] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const processingRef = useRef(false);

   // Snapshot of the product locked at dialog-open time so it never changes mid-submission
  const [lockedProduct, setLockedProduct] = useState<{
    name: string; image: string; cost: number; profit: number; commission: number;
    group: string; isPremium: boolean; productIndex: number;
    // For premium dual-product combos
    secondProduct?: { name: string; image: string; cost: number; profit: number };
  } | null>(null);

  const [cloudProfile, setCloudProfile] = useState<ProfileData | null>(null);
  const [dbAssignment, setDbAssignment] = useState<TaskAssignmentRecord | null>(null);
  const [assignmentLoaded, setAssignmentLoaded] = useState(false);
  const currentMembership = (cloudProfile?.membership ?? user?.membership ?? 'normal') as MembershipLevel;

  // Force re-render when submissions change
  const [storageVersion, setStorageVersion] = useState(0);
  const [platformClosed, setPlatformClosed] = useState(false);

  // ---- Position-triggered events (Spin & Win / Magic Box / Check-in) ----
  const [eventAssignments, setEventAssignments] = useState<EventAssignment[]>([]);
  const [eventConfigs, setEventConfigs] = useState<EventConfig[]>([]);
  const [activeEvent, setActiveEvent] = useState<EventAssignment | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const loadEvents = async () => {
      const [a, c] = await Promise.all([fetchUserAssignments(user.id), fetchEventConfigs()]);
      if (!cancelled) { setEventAssignments(a); setEventConfigs(c); }
    };
    void loadEvents();
    const channel = supabase
      .channel(`user-events-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_assignments', filter: `user_id=eq.${user.id}` }, () => {
        void loadEvents();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_configs' }, () => {
        void loadEvents();
      })
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user?.id, storageVersion]);

  useEffect(() => {
    fetchPlatformClosed().then(setPlatformClosed).catch(error => {
      console.error('Unable to load task availability setting:', error);
      setPlatformClosed(true);
      toast.error('Unable to verify task availability');
    });
    const unsub = subscribePlatformClosed(setPlatformClosed);
    return unsub;
  }, []);

  // While the mandatory event gate is open, watch for the assignment being cleared
  // (i.e. the user claimed the reward) and unlock the submission immediately.
  useEffect(() => {
    if (!activeEvent || !user) return;
    let cancelled = false;
    const check = async () => {
      const fresh = await fetchUserAssignments(user.id);
      if (cancelled) return;
      setEventAssignments(fresh);
      const still = fresh.find(e => e.id === activeEvent.id);
      if (!still || isAssignmentPlayed(user.id, activeEvent.event_type, activeEvent.id)) {
        setActiveEvent(null);
        try { const p = await fetchProfile(user.id); if (p) setCloudProfile(p); } catch (e) { console.error(e); }
        toast.success('Reward claimed — you can now continue your submission.');
      }
    };
    const interval = setInterval(check, 3000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [activeEvent?.id, user?.id]);

  const loadCloudProfile = useCallback(async () => {
    if (!user) return;
    const profile = await fetchProfile(user.id);
    if (profile) setCloudProfile(profile);
  }, [user]);

  const loadAssignment = useCallback(async () => {
    if (!user) return;
    const assignment = await fetchUserTaskAssignment(user.id);
    setDbAssignment(assignment);
    setAssignmentLoaded(true);
  }, [user]);

  useEffect(() => {
    loadCloudProfile();
    loadAssignment();
    if (user) {
      loadSubmissions(user.id).then(() => setStorageVersion(v => v + 1));
    }
    // Preload warehouse for the user's level so products render instantly when Start is tapped
    if (user) {
      generateWarehouseForLevelWithEdits(currentMembership).catch(() => {});
    }
  }, [loadCloudProfile, loadAssignment, currentMembership]);

  // Realtime subscription for profile balance changes and task assignment changes
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('task-balance-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `user_id=eq.${user.id}` }, () => {
        loadCloudProfile();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_assignments', filter: `user_id=eq.${user.id}` }, () => {
        loadAssignment();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'submissions', filter: `user_id=eq.${user.id}` }, async () => {
        // Admin cleared records or new submission added — refresh local cache and bump version
        await loadSubmissions(user.id);
        setStorageVersion(v => v + 1);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'warehouse_edits' }, async () => {
        invalidateWarehouseEditsCache();
        try {
          await generateWarehouseForLevelWithEdits(currentMembership);
          setStorageVersion(v => v + 1);
        } catch (error) {
          console.error('Unable to refresh warehouse products:', error);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, loadCloudProfile, loadAssignment, currentMembership]);

  // Auto-assign: ONLY when admin has deleted the assignment (no assignment exists) and balance meets threshold.
  // When tasks reach the limit (e.g. 30/30), do NOT auto-reset — admin must clear records first.
  // The assignment row persists until admin explicitly deletes it, blocking any auto-assign.
  const [autoResetInProgress, setAutoResetInProgress] = useState(false);
  useEffect(() => {
    if (!user || !assignmentLoaded || !cloudProfile || autoResetInProgress) return;
    const membership = currentMembership;
    const balance = cloudProfile.balance ?? 0;
    const requiredBalance = AUTO_RESET_BALANCE[membership];
    if (balance < requiredBalance) return;

    const hardLimit = MEMBERSHIP_LIMITS[membership];
    const dayCount = membership === 'trial' ? 1 : 5;
    const allGroups = Array.from({ length: dayCount * 2 }, (_, i) => `Day ${Math.floor(i / 2) + 1} ${i % 2 === 0 ? 'A' : 'B'}`);
    const pickGroup = () => allGroups[Math.floor(Math.random() * allGroups.length)];

    // Only auto-assign when NO assignment exists (admin never created or has wiped it).
    // When admin uses "Clear Record" the assignment row stays but submissions are deleted —
    // the realtime submissions subscription above refreshes the local cache and the
    // currentProductIndex effect resets to 0, so the user can submit immediately
    // against their existing group without needing a new assignment.
    const shouldAssign = !dbAssignment;
    if (!shouldAssign) return;

    setAutoResetInProgress(true);
    const newGroup = pickGroup();

    const run = async () => {
      await upsertTaskAssignment({
        userId: user.id,
        userName: cloudProfile.name || user.name || '',
        membership,
        maxSubmissions: hardLimit,
        premiumTasks: 0,
        group: newGroup,
        isManual: false,
        premiumProduct: null,
      });
      await loadAssignment();
      toast.success(`Tasks are ready! Group: ${newGroup}. You can start submitting.`, { duration: 5000 });
      setCurrentProductIndex(0);
      setAutoResetInProgress(false);
    };
    run().catch(() => setAutoResetInProgress(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, assignmentLoaded, cloudProfile?.balance, currentMembership, dbAssignment, storageVersion]);

  // Keep currentProductIndex in sync with submissions for the assigned group
  useEffect(() => {
    if (!user || !dbAssignment?.group) return;
    const groupSubs = getGroupSubmissions(user.id, dbAssignment.group);
    setCurrentProductIndex(groupSubs.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageVersion, user?.id, dbAssignment?.group]);

  // Get assigned products for this user from DB assignment (async due to DB edits)
  const [assignedProducts, setAssignedProducts] = useState<any[]>([]);
  const [assignedGroup, setAssignedGroup] = useState('');
  const [premiumProduct, setPremiumProduct] = useState<any>(null);

  // Serialize premium product data so React detects changes reliably (object reference comparison won't catch JSON field updates)
  const premiumProductKey = dbAssignment?.premiumProduct ? JSON.stringify(dbAssignment.premiumProduct) : 'none';
  const assignmentGroup = dbAssignment?.group || '';

  useEffect(() => {
    if (!user || !dbAssignment) {
      setAssignedProducts([]);
      setAssignedGroup('');
      setPremiumProduct(null);
      return;
    }
    getAssignedProductsFromAssignment(dbAssignment, currentMembership).then(result => {
      let products = [...result.products];
      const pp = result.premiumProduct;
      // Inject premium combo at the assigned position, padding array if needed
      if (pp && pp.position >= 1) {
        const idx = pp.position - 1; // Convert 1-indexed to 0-indexed
        // Pad the array if position exceeds current length
        while (products.length <= idx) {
          products.push({ name: 'Product', image: '', price: 0, commission: 0 } as any);
        }
        const original: any = products[idx] || {};
        products[idx] = {
          ...original,
          name: pp.name,
          image: pp.image || original.image || '',
          price: pp.amount,
          commission: pp.commission ?? original.commission,
          _isPremiumCombo: true,
          _premiumData: pp,
        };
      }
      setAssignedProducts(products);
      setAssignedGroup(result.group);
      setPremiumProduct(pp);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, currentMembership, assignmentGroup, premiumProductKey, storageVersion]);

  if (!user) return null;

  const hardLimit = MEMBERSHIP_LIMITS[currentMembership];
  // Always honor the user's CURRENT membership tier limit, ignoring any stale
  // maxSubmissions cached on an older assignment record.
  const limit = hardLimit;
  const groupSubmissions = dbAssignment?.group ? getGroupSubmissions(user.id, dbAssignment.group) : [];
  const submitted = groupSubmissions.length;
  const todaySubmissions = getTodaySubmissions(user.id);
  const todayEarnings = todaySubmissions.reduce((sum, s) => sum + s.profit, 0);

  // Use cloud balance
  const balance = cloudProfile?.balance ?? 0;
  const onHold = cloudProfile?.on_hold_balance ?? 0;

  // Build a dedup set from prior submissions for this group. Each submission contributes
  // every identifying token we know — name, combined combo name ("A + B"), each side of
  // the combo, and the image URL — so the same product can never be submitted twice in a
  // single group cycle, regardless of whether it's a regular product or a premium combo.
  const norm = (s: string) => (s || '').trim().toLowerCase();
  const submittedTokens = new Set<string>();
  for (const s of groupSubmissions) {
    const fullName = norm(s.productName);
    if (fullName) {
      submittedTokens.add(`n:${fullName}`);
      // Split combo names so "A + B" also matches a future "A" or "B" attempt
      for (const part of fullName.split('+').map(p => p.trim()).filter(Boolean)) {
        submittedTokens.add(`n:${part}`);
      }
    }
  }
  const isAlreadySubmitted = (p: any) => {
    if (!p) return false;
    const isCombo = !!p._isPremiumCombo;
    const primaryName = norm(isCombo ? p._premiumData?.name : p.name);
    const secondName = isCombo ? norm(p._premiumData?.name2) : '';
    const comboName = isCombo && secondName ? norm(`${p._premiumData?.name} + ${p._premiumData?.name2}`) : '';
    if (primaryName && submittedTokens.has(`n:${primaryName}`)) return true;
    if (secondName && submittedTokens.has(`n:${secondName}`)) return true;
    if (comboName && submittedTokens.has(`n:${comboName}`)) return true;
    return false;
  };
  // The next task must be based on saved submissions, not only the local
  // index state. Realtime/local state can briefly run one ahead and block
  // the final allowed product (for example Silver at 34/35).
  const nextSubmissionIndex = Math.min(currentProductIndex, submitted);
  let effectiveIndex = nextSubmissionIndex;
  while (
    effectiveIndex < assignedProducts.length &&
    isAlreadySubmitted(assignedProducts[effectiveIndex])
  ) {
    effectiveIndex++;
  }
  const currentProduct = assignedProducts[effectiveIndex] || null;
  const commissionRate = currentProduct?.commission ?? levelConfig[currentMembership].commission;
  const cost = currentProduct?.price ?? 0;
  const profit = +(cost * commissionRate / 100).toFixed(2);

  // Check if current product is a premium combo (injected into the array at the assigned position)
  const isPremiumPosition = !!currentProduct?._isPremiumCombo;
  const premiumComboData = currentProduct?._premiumData;
  const premiumCommissionRate = isPremiumPosition ? (premiumComboData?.commission ?? commissionRate) : commissionRate;
  const displayName = isPremiumPosition ? premiumComboData.name : (currentProduct?.name || 'Product');
  const displayCost = isPremiumPosition ? premiumComboData.amount : cost;
  const displayProfit = isPremiumPosition ? +(premiumComboData.amount * premiumCommissionRate / 100).toFixed(2) : profit;
  const displayImage = isPremiumPosition ? (premiumComboData.image || currentProduct?.image || '') : (currentProduct?.image || '');

  const pendingProduct = getPendingProduct(user.id);

  // Check if user has any real task assignment from DB
  const hasAssignment = !!dbAssignment;

  const handleStart = async () => {
    // Prevent double-tap: only one Start action may run at a time, and never
    // while a product dialog is already open or a submission is processing.
    if (processingRef.current || showProduct) return;
    processingRef.current = true;
    setIsProcessing(true);
    try {
    if (platformClosed) {
      toast.error("We're closed for today. Task submissions are paused — please check back tomorrow.", { duration: 6000 });
      return;
    }
    // Trial tier: enforce $25 minimum balance to start
    if (currentMembership === 'trial' && (cloudProfile?.balance ?? 0) < 25) {
      toast.error('Trial requires a minimum balance of $25 to start. Please deposit to begin your trial tasks.', { duration: 6000 });
      return;
    }
    // Check if user has an upgrade target set by admin
    const upgradeTarget = getUpgradeTarget(user.id);
    if (upgradeTarget) {
      toast.error(`You must upgrade to ${MEMBERSHIP_LABELS[upgradeTarget.targetLevel]} before you can submit tasks. Go to Activities to upgrade.`, { duration: 6000 });
      return;
    }

    if (submitted >= limit) {
      toast.error('No task available, please contact customer support', { duration: 5000 });
      return;
    }

    // Mandatory event gate: if the admin set an event at this exact submission
    // position, the user must claim it on the Events & Rewards page first.
    const nextPosition = submitted + 1;
    const freshEvents = await fetchUserAssignments(user.id);
    setEventAssignments(freshEvents);
    const dueEvent = freshEvents.find(
      e => Number(e.position) === nextPosition && !isAssignmentPlayed(user.id, e.event_type, e.id),
    );
    if (dueEvent) {
      setActiveEvent(dueEvent);
      return;
    }

    if (!hasAssignment) {
      // No assignment yet — the auto-assign effect will create one when balance qualifies.
      toast.info('Preparing your tasks, please wait a moment...', { duration: 3000 });
      return;
    }

    // If assignment exists but products haven't loaded yet, fetch them now so user
    // doesn't have to tap Start again
    let productsForStart = assignedProducts;
    let groupForStart = assignedGroup;
    if (productsForStart.length === 0 && dbAssignment) {
      const result = await getAssignedProductsFromAssignment(dbAssignment, currentMembership);
      let prods = [...result.products];
      const pp = result.premiumProduct;
      if (pp && pp.position >= 1) {
        const idx = pp.position - 1;
        while (prods.length <= idx) prods.push({ name: 'Product', image: '', price: 0, commission: 0 } as any);
        const original: any = prods[idx] || {};
        prods[idx] = { ...original, name: pp.name, image: pp.image || original.image || '', price: pp.amount, commission: pp.commission ?? original.commission, _isPremiumCombo: true, _premiumData: pp };
      }
      setAssignedProducts(prods);
      setAssignedGroup(result.group);
      setPremiumProduct(pp);
      productsForStart = prods;
      groupForStart = result.group;
    }

    // Recompute the effective current product against the (possibly freshly loaded) array
    const latestSubmitted = dbAssignment?.group ? getGroupSubmissions(user.id, dbAssignment.group).length : submitted;
    let effIdx = Math.min(currentProductIndex, latestSubmitted);
    while (effIdx < productsForStart.length && isAlreadySubmitted(productsForStart[effIdx])) effIdx++;
    const curProd: any = productsForStart[effIdx] || null;

    // Final dedup guard — never allow the same product to start twice in this group.
    // This catches stale state and double-taps that slipped past the React-level guards.
    if (curProd && isAlreadySubmitted(curProd)) {
      toast.info('This product was already submitted in this group. Loading the next one…', { duration: 3000 });
      setCurrentProductIndex(effIdx + 1);
      return;
    }
    const curIsPremium = !!curProd?._isPremiumCombo;
    const curPremiumData = curProd?._premiumData;
    const curCommission = curProd?.commission ?? levelConfig[currentMembership].commission;
    const curCost = curProd?.price ?? 0;
    const curProfit = +(curCost * curCommission / 100).toFixed(2);
    const curName = curIsPremium ? curPremiumData.name : (curProd?.name || 'Product');
    const curCostDisp = curIsPremium ? curPremiumData.amount : curCost;
    const curProfitDisp = curIsPremium ? +(curPremiumData.amount * (curPremiumData?.commission ?? curCommission) / 100).toFixed(2) : curProfit;
    const curImage = curIsPremium ? (curPremiumData.image || curProd?.image || '') : (curProd?.image || '');
    const curCommRate = curIsPremium ? (curPremiumData?.commission ?? curCommission) : curCommission;

    // If there's a pending product, block and show message
    if (pendingProduct) {
      toast.error('You have a pending product. Please submit the pending product from your Records page to continue.');
      return;
    }

    // Hard cap: only show "No task available" when the user has ACTUALLY submitted
    // the full tier quota (e.g. 25/25 for Trial). Never fire it based solely on the
    // running effIdx, which can be advanced by the dedup skip loop above and would
    // otherwise block the user before they complete the required submissions.
    if (latestSubmitted >= limit) {
      toast.error('No task available, please contact customer support', { duration: 5000 });
      return;
    }

    if (effIdx >= productsForStart.length || effIdx >= limit) {
      // Ran out of products in current group BEFORE reaching the tier limit — auto-pick a new group
      // of the same level so the user can keep submitting. Do NOT show "no task available" here.
      const dayCount = currentMembership === 'trial' ? 1 : 5;
      const allGroups = Array.from({ length: dayCount * 2 }, (_, i) => `Day ${Math.floor(i / 2) + 1} ${i % 2 === 0 ? 'A' : 'B'}`);
      const otherGroups = allGroups.filter(g => g !== dbAssignment?.group);
      const newGroup = otherGroups[Math.floor(Math.random() * otherGroups.length)] || allGroups[0];
      await upsertTaskAssignment({
        userId: user.id,
        userName: cloudProfile?.name || user.name || '',
        membership: currentMembership,
        maxSubmissions: limit,
        premiumTasks: dbAssignment?.premiumTasks ?? 0,
        group: newGroup,
        isManual: false,
        premiumProduct: null,
      });
      await loadAssignment();
      setCurrentProductIndex(0);
      toast.success('Preparing no task', { duration: 4000 });
      return;
    }

    // For premium positions, use the stored dual-product combo data
    const isPremium = curIsPremium;
    let taskCost = isPremium ? curPremiumData.amount : curCost;
    let secondProduct: { name: string; image: string; cost: number; profit: number } | undefined;

    if (isPremium && curPremiumData) {
      // Build second product from the stored premium combo data
      const p2Cost = curPremiumData.price2 || 0;
      const p2Profit = +(p2Cost * curCommRate / 100).toFixed(2);
      secondProduct = {
        name: curPremiumData.name2 || 'Product 2',
        image: curPremiumData.image2 || curPremiumData.image || '',
        cost: p2Cost,
        profit: p2Profit,
      };
      taskCost = curPremiumData.amount; // Already the combined total
    }

    // Check if user has sufficient balance
    if (balance < taskCost) {
      await holdFundsForTask(user.id, taskCost);
      await loadCloudProfile();
      
      setPendingProduct({
        userId: user.id,
        productName: isPremium ? `${curPremiumData.name} + ${secondProduct?.name || 'Product'}` : curName,
        productImage: curImage,
        cost: taskCost,
        commission: curCommRate,
        profit: isPremium ? curProfitDisp + (secondProduct?.profit || 0) : curProfitDisp,
        group: groupForStart,
        isPremium: !!isPremium,
        productIndex: effIdx,
        createdAt: new Date().toISOString(),
        secondProduct: isPremium && secondProduct ? secondProduct : undefined,
      });
      setCurrentProductIndex(effIdx + 1);
      const negativeAmount = taskCost - balance;
      toast.error(
        `Insufficient balance! Your balance is now -$${negativeAmount.toFixed(2)}. Product is on hold ($${taskCost.toFixed(2)}). Please deposit funds to continue.`,
        { duration: 8000 }
      );
      return;
    }

    // Deduct cost from balance and hold it
    await holdFundsForTask(user.id, taskCost);
    await loadCloudProfile();

    // Lock the product snapshot so it can't change while dialog is open
    setLockedProduct({
      name: curName, image: curImage,
      cost: isPremium ? (curPremiumData.price1 || curPremiumData.amount) : curCostDisp,
      profit: curProfitDisp, commission: curCommRate,
      group: groupForStart, isPremium: !!isPremium, productIndex: effIdx,
      secondProduct,
    });
    setIsSubmittingPending(false);
    setUserRating(0);
    setUserReview('');
    setShowProduct(true);
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  };

  // When user closes the dialog without submitting, keep funds on hold and put product in pending
  const handleDialogClose = (open: boolean) => {
    if (!open && showProduct && !isSubmittingPending) {
      const lp = lockedProduct;
      if (lp && onHold > 0) {
        setPendingProduct({
          userId: user.id,
          productName: lp.name,
          productImage: lp.image,
          cost: lp.cost,
          commission: lp.commission,
          profit: lp.profit,
          group: lp.group,
          isPremium: lp.isPremium,
          productIndex: lp.productIndex,
          createdAt: new Date().toISOString(),
          secondProduct: lp.secondProduct,
        });
        setCurrentProductIndex(prev => prev + 1);
        toast.warning('Product moved to Pending. Funds remain on hold until you submit it.');
      }
    }
    setShowProduct(false);
    setLockedProduct(null);
  };

  const creditAndRecord = async (name: string, image: string, pCost: number, pComm: number, pProfit: number, pGroup: string, premium: boolean, returnHeld: boolean) => {
    await addSubmission({
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      userId: user.id,
      productName: name,
      productImage: image,
      cost: pCost,
      commission: pComm,
      profit: pProfit,
      rating: userRating || undefined,
      review: userReview || undefined,
      submittedAt: new Date().toISOString(),
      group: pGroup,
      isPremium: premium,
    });

    // Return held amount + profit to balance via cloud
    if (returnHeld) {
      await releaseOnHoldFundsToBalance(user.id, pProfit);
      await loadCloudProfile();
    }

    // Credit referrer via cloud (only if referral commission is enabled for this account)
    const profile = await fetchProfile(user.id);
    if (profile?.referred_by && profile.referral_commission_enabled) {
      await creditReferrerCloud(profile.referred_by, pProfit);
    }
  };

  const handleSubmitProduct = async () => {
    // Prevent double-tap on Submit / Submit Task — one submission counts once,
    // and combos (treated as a single product) also count once.
    if (processingRef.current) return;
    processingRef.current = true;
    setIsProcessing(true);
    try {
    if (isSubmittingPending && pendingProduct) {
      const currentProfit = pendingProduct.profit;
      await loadSubmissions(user.id);
      const prevSubmissions = getGroupSubmissions(user.id, pendingProduct.group);
      // Separate combo profit from regular product profits for range validation
      const accumulatedRegularProfit = prevSubmissions.filter(s => !s.isPremium).reduce((sum, s) => sum + s.profit, 0);
      const accumulatedComboProfit = prevSubmissions.filter(s => s.isPremium).reduce((sum, s) => sum + s.profit, 0);
      const regularProfit = pendingProduct.isPremium ? accumulatedRegularProfit : +(accumulatedRegularProfit + currentProfit).toFixed(2);
      const comboProfit = pendingProduct.isPremium ? +(accumulatedComboProfit + currentProfit).toFixed(2) : accumulatedComboProfit;
      const finalTotalProfit = +(regularProfit + comboProfit).toFixed(2);
      const isLastSubmission = (prevSubmissions.length + 1) >= limit;

      const profitRangeError = getTaskSetProfitRangeError({
        previousSubmissions: prevSubmissions,
        currentProfit,
        currentIsPremium: pendingProduct.isPremium,
        membership: currentMembership,
        submissionLimit: limit,
      });
      if (profitRangeError) {
        toast.error(profitRangeError, { duration: 8000 });
        return;
      }

      await creditAndRecord(pendingProduct.productName, pendingProduct.productImage, pendingProduct.cost, pendingProduct.commission, pendingProduct.profit, pendingProduct.group, pendingProduct.isPremium, true);
      clearPendingProduct(user.id);

      if (isLastSubmission) {
        toast.success(`All products submitted! Total earnings: $${finalTotalProfit.toFixed(2)}${comboProfit > 0 ? ` (includes $${comboProfit.toFixed(2)} combo premium)` : ''}`, { duration: 6000 });
      } else {
        toast.success(`Pending product submitted! Earned $${pendingProduct.profit.toFixed(2)}`);
      }
    } else if (lockedProduct) {
      const currentProfit = lockedProduct.profit + (lockedProduct.secondProduct?.profit || 0);
      const totalCost = lockedProduct.cost + (lockedProduct.secondProduct?.cost || 0);

      await loadSubmissions(user.id);
      const prevSubmissions = getGroupSubmissions(user.id, lockedProduct.group);
      // Separate combo profit from regular product profits for range validation
      const accumulatedRegularProfit = prevSubmissions.filter(s => !s.isPremium).reduce((sum, s) => sum + s.profit, 0);
      const accumulatedComboProfit = prevSubmissions.filter(s => s.isPremium).reduce((sum, s) => sum + s.profit, 0);
      const regularProfit = lockedProduct.isPremium ? accumulatedRegularProfit : +(accumulatedRegularProfit + currentProfit).toFixed(2);
      const comboProfit = lockedProduct.isPremium ? +(accumulatedComboProfit + currentProfit).toFixed(2) : accumulatedComboProfit;
      const finalTotalProfit = +(regularProfit + comboProfit).toFixed(2);
      const isLastSubmission = (prevSubmissions.length + 1) >= limit;

      const profitRangeError = getTaskSetProfitRangeError({
        previousSubmissions: prevSubmissions,
        currentProfit,
        currentIsPremium: lockedProduct.isPremium,
        membership: currentMembership,
        submissionLimit: limit,
      });
      if (profitRangeError) {
        toast.error(profitRangeError, { duration: 8000 });
        return;
      }

      await creditAndRecord(lockedProduct.name, lockedProduct.image, totalCost, lockedProduct.commission, currentProfit, lockedProduct.group, lockedProduct.isPremium, true);

      if (isLastSubmission) {
        toast.success(`All products submitted! Total earnings: $${finalTotalProfit.toFixed(2)}${comboProfit > 0 ? ` (includes $${comboProfit.toFixed(2)} combo premium)` : ''}`, { duration: 6000 });
      } else {
        toast.success(`Submitted! Earned $${currentProfit.toFixed(2)}`);
      }
      setCurrentProductIndex(prev => prev + 1);
    }
    setShowProduct(false);
    setIsSubmittingPending(false);
    setLockedProduct(null);
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  };

  // Display values for dialog - use locked snapshot or pending product data
  const dialogName = isSubmittingPending && pendingProduct ? pendingProduct.productName : (lockedProduct?.name ?? displayName);
  const dialogImage = isSubmittingPending && pendingProduct ? pendingProduct.productImage : (lockedProduct?.image ?? displayImage);
  const dialogCost = isSubmittingPending && pendingProduct ? pendingProduct.cost : (lockedProduct?.cost ?? displayCost);
  const dialogProfit = isSubmittingPending && pendingProduct ? pendingProduct.profit : (lockedProduct?.profit ?? displayProfit);
  const dialogCommission = isSubmittingPending && pendingProduct ? pendingProduct.commission : (lockedProduct?.commission ?? commissionRate);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Go back to home" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-display text-xl font-bold">Starting</h1>
        </div>
        <MembershipBadge level={currentMembership} size="md" />
      </div>

      <div className="space-y-3 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50/80 via-white to-white p-4 shadow-sm sm:p-5">
        <div className="grid grid-cols-[36px_96px_1fr] items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-100 text-primary"><Wallet className="h-4 w-4" /></span>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-orange-800">Balance</p>
          <p className={`font-display text-2xl font-black tracking-tight ${balance < 0 ? 'text-red-600' : 'text-slate-700'}`}>${balance.toFixed(2)}</p>
        </div>
        <div className="grid grid-cols-[36px_96px_1fr] items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><DollarSign className="h-4 w-4" /></span>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-800">Profit</p>
          <p className="font-display text-2xl font-black tracking-tight text-emerald-700">${todayEarnings.toFixed(2)}</p>
        </div>
        <div className="grid grid-cols-[36px_96px_1fr] items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-red-100 text-red-700"><Clock className="h-4 w-4" /></span>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-800">Frozen</p>
          <p className="font-display text-2xl font-black tracking-tight text-red-700">${onHold.toFixed(2)}</p>
        </div>
      </div>

      <section className="rounded-2xl border border-klook-line bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-slate-900">Top Rated &amp; Best Selling Hotels</h2>
        <div className="starting-hotel-orbit">
          {featuredHotels.map((hotel, index) => (
            <article key={hotel.name} className={`starting-hotel-orbit__card starting-hotel-orbit__card--${index + 1}`}>
              <img
                src={`https://images.unsplash.com/${hotel.image}?auto=format&fit=crop&w=360&q=80`}
                alt={hotel.name}
                loading="lazy"
                onError={event => { event.currentTarget.src = '/hotels/room-placeholder.svg'; }}
              />
              <div className="starting-hotel-orbit__details">
                <h3>{hotel.name}</h3>
                <p>{hotel.location} <span>·</span> <Star aria-hidden="true" /> {hotel.rating} ({hotel.reviews})</p>
                <strong>${hotel.price.toFixed(2)}</strong>
              </div>
            </article>
          ))}
          <Button
            onClick={handleStart}
            disabled={submitted >= limit || isProcessing || showProduct}
            className="starting-hotel-orbit__start group"
          >
            <span className="relative">Start</span>
            <span className="starting-hotel-orbit__count">{Math.min(submitted, limit)}/{limit}</span>
          </Button>
        </div>
      </section>

      {/* Operating Hours Notice */}
      <div className="space-y-2 rounded-xl border border-klook-line bg-white p-4">
        <h3 className="font-display text-sm font-bold text-slate-900">Operating Hours</h3>
        <p className="text-sm text-slate-600">• Hotel stay tasks are available daily from 10:00 to 22:59.</p>
        <div className="rounded-lg border border-orange-100 bg-orange-50/60 p-3 text-center">
          <p className="text-xs text-muted-foreground">
            <strong>Notice:</strong> For further explanation, please click "Support" on the platform to contact our online customer service
          </p>
        </div>
      </div>

      {/* Product Submission Dialog */}
      <Dialog open={showProduct} onOpenChange={handleDialogClose}>
        <DialogContent className="w-[100vw] h-[100vh] max-w-[100vw] max-h-[100vh] sm:w-full sm:max-w-lg sm:h-auto sm:max-h-[95vh] p-0 overflow-y-auto bg-background border-0 sm:border sm:rounded-lg rounded-none" aria-describedby={undefined}>
          <DialogTitle className="sr-only">Product Submission</DialogTitle>
          {(currentProduct || isSubmittingPending) && (
            <div className="text-center">
              {isSubmittingPending && (
                <div className="bg-amber-500/10 border-b border-amber-500/20 px-5 py-2">
                  <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">⚠ Pending Product</p>
                </div>
              )}

              {/* Premium dual-product layout */}
              {lockedProduct?.secondProduct && !isSubmittingPending ? (
                <>
                  {/* Premium Combo Banner */}
                  <div className="bg-amber-500/10 border-b border-amber-500/20 px-5 py-2">
                    <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">🎁 Premium Combo</p>
                  </div>

                  <h2 className="font-display text-base font-bold pt-4 px-5">
                    {lockedProduct.name} + {lockedProduct.secondProduct.name}
                  </h2>

                  {/* Product 1 */}
                  <div className="px-5 pt-3">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl overflow-hidden border shadow-md w-24 h-24 flex-shrink-0 bg-muted">
                        <img src={lockedProduct.image} alt={lockedProduct.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="text-left space-y-1 pt-1 flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{lockedProduct.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Cost: <span className="font-bold text-foreground">${lockedProduct.cost.toFixed(2)}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Product 2 */}
                  <div className="px-5 pt-3">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl overflow-hidden border shadow-md w-24 h-24 flex-shrink-0 bg-muted">
                        <img src={lockedProduct.secondProduct.image} alt={lockedProduct.secondProduct.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="text-left space-y-1 pt-1 flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{lockedProduct.secondProduct.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Cost: <span className="font-bold text-foreground">${lockedProduct.secondProduct.cost.toFixed(2)}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Combined details */}
                  <div className="px-5 pt-3 pb-2 space-y-1">
                    <div className="border-t pt-3 space-y-1">
                      <p className="text-sm text-muted-foreground">
                        Combined Cost: <span className="font-bold text-foreground">${(lockedProduct.cost + lockedProduct.secondProduct.cost).toFixed(2)}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Total Profit: <span className="font-bold text-green-600">${(lockedProduct.profit + lockedProduct.secondProduct.profit).toFixed(2)}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Commission: <span className="font-bold text-foreground">{lockedProduct.commission}%</span>
                      </p>
                    </div>
                  </div>

                  <div className="border-t mx-5" />
                  <div className="px-5 pt-3 pb-2">
                    <p className="text-sm text-muted-foreground mb-2">Rating (optional):</p>
                    <div className="flex justify-center gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button key={star} onClick={() => setUserRating(prev => prev === star ? 0 : star)} className="focus:outline-none">
                          <Star className={`h-6 w-6 transition-colors ${star <= userRating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="px-5 pb-3">
                    <p className="text-sm text-muted-foreground mb-1">Review (optional):</p>
                    <Textarea value={userReview} onChange={e => setUserReview(e.target.value)} placeholder="Share your thoughts..." className="text-sm min-h-[50px]" />
                  </div>

                  {/* Single submit for both */}
                  <div className="px-5 pb-5 pt-1">
                    <Button onClick={handleSubmitProduct} disabled={isProcessing} className="w-full font-bold font-display text-sm py-3">
                      {isProcessing ? 'Submitting...' : 'Submit Task'}
                    </Button>
                  </div>
                </>
              ) : (
                /* Standard single-product layout */
                <>
                  <h2 className="font-display text-lg font-bold pt-5 px-5">{dialogName}</h2>
                  <div className="px-8 py-4">
                    <div className="rounded-xl overflow-hidden border shadow-md mx-auto w-full max-w-[220px] aspect-square bg-muted">
                      <img src={dialogImage} alt={dialogName} className="w-full h-full object-cover" />
                    </div>
                  </div>
                  <div className="space-y-1 px-5 pb-3">
                    <p className="text-sm text-muted-foreground">
                      Cost: <span className="font-bold text-foreground">${dialogCost.toFixed(2)}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Profit: <span className="font-bold text-green-600">${dialogProfit.toFixed(2)}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Commission: <span className="font-bold text-foreground">{dialogCommission}%</span>
                    </p>
                  </div>
                  <div className="border-t mx-5" />
                  <div className="px-5 pt-3 pb-2">
                    <p className="text-sm text-muted-foreground mb-2">Rating (optional):</p>
                    <div className="flex justify-center gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button key={star} onClick={() => setUserRating(prev => prev === star ? 0 : star)} className="focus:outline-none">
                          <Star className={`h-7 w-7 transition-colors ${star <= userRating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="px-5 pb-4">
                    <p className="text-sm text-muted-foreground mb-2">Review (optional):</p>
                    <Textarea value={userReview} onChange={e => setUserReview(e.target.value)} placeholder="Share your thoughts..." className="text-sm min-h-[60px]" />
                  </div>
                  <div className="px-5 pb-5">
                    <Button onClick={handleSubmitProduct} disabled={isProcessing} className="w-full font-bold font-display text-sm py-3">
                      {isProcessing ? 'Submitting...' : 'Submit Task'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!activeEvent} onOpenChange={() => { /* mandatory */ }}>
        <DialogContent
          className="sm:max-w-sm border-0 p-0 overflow-hidden [&>button]:hidden"
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <div className="space-y-5 bg-white px-6 py-7 text-center text-slate-900">
            <DialogTitle className="font-display text-2xl font-black text-slate-900">
              {activeEvent?.event_type === 'spin' ? 'Spin & Win unlocked'
                : activeEvent?.event_type === 'magic_box' ? 'Magic Box unlocked'
                : 'Daily Check-in unlocked'}
            </DialogTitle>
            <p className="text-sm text-slate-600">
              An event has been unlocked at task #{submitted + 1}. Go to Events &amp; Rewards and claim it
              before you can continue with this submission.
            </p>
            <Button className="w-full h-11" onClick={() => navigate('/dashboard/rewards')}>
              Go to Events &amp; Rewards
            </Button>
            <button
              type="button"
              className="text-xs text-slate-500 underline"
              onClick={async () => {
                const fresh = await fetchUserAssignments(user.id);
                setEventAssignments(fresh);
                const still = fresh.find(
                  e => Number(e.position) === submitted + 1 && !isAssignmentPlayed(user.id, e.event_type, e.id),
                );
                if (still) { toast.error('Please claim your event first.'); return; }
                setActiveEvent(null);
                try { const p = await fetchProfile(user.id); if (p) setCloudProfile(p); } catch (e) { console.error(e); }
                toast.success('Event completed — you can now continue your submission.');
              }}
            >
              I have claimed it
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
