import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Clock, CheckCircle2, XCircle, Search, Trash2, Eye, RotateCcw, FilePlus2, Inbox, Archive, ArrowDownToLine, ArrowUpFromLine, ChevronRight, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { loadTransactions, updateTransaction, deleteTransaction, addTransaction, type Transaction } from '@/lib/transactionStore';
import {
  getRegisteredUsers,
  saveRegisteredUsers,
  getTrainingAccounts,
  saveTrainingAccounts,
  SUPER_ADMIN_EMAIL,
  fetchWalletAddressesFromCloud,
  getWalletAddresses,
  isAdminRole,
  type DepositWalletAddresses,
} from '@/lib/userStore';
import { updateUpgradeRequest, getUpgradeRequests, clearUpgradeTarget } from '@/lib/upgradeStore';
import { fetchProfile, adminUpdateProfile, fetchAllProfiles, type ProfileData } from '@/lib/profileStore';
import { clearPendingProduct, clearHoldAmount, clearNegativeFlag } from '@/lib/submissionStore';
import type { MembershipLevel } from '@/types/membership';
import { supabase } from '@/integrations/supabase/client';

const USER_WALLET_COLUMNS = 'id,label,crypto,address';

const statusConfig: Record<string, { icon: typeof CheckCircle2; className: string; label: string }> = {
  pending: { icon: Clock, className: 'text-yellow-600 bg-yellow-500/10 border-yellow-500/20', label: 'Pending' },
  under_review: { icon: RotateCcw, className: 'text-blue-600 bg-blue-500/10 border-blue-500/20', label: 'Under Review' },
  approved: { icon: CheckCircle2, className: 'text-green-600 bg-green-500/10 border-green-500/20', label: 'Approved' },
  rejected: { icon: XCircle, className: 'text-destructive bg-destructive/10 border-destructive/20', label: 'Rejected' },
};

export default function Payments() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [search, setSearch] = useState('');
  // Navigation: index -> new | completed; completed -> deposit | withdraw -> user -> history
  const [view, setView] = useState<'index' | 'new' | 'completed' | 'completed-list' | 'user-history'>('index');
  const [completedType, setCompletedType] = useState<'deposit' | 'withdraw'>('deposit');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedUserName, setSelectedUserName] = useState<string>('');
  const [viewTx, setViewTx] = useState<Transaction | null>(null);
  const [trackingDialog, setTrackingDialog] = useState<Transaction | null>(null);
  const [trackingStatus, setTrackingStatus] = useState<Transaction['status']>('pending');
  const [trackingNote, setTrackingNote] = useState('');
  const [generateOpen, setGenerateOpen] = useState(false);
  const [allProfiles, setAllProfiles] = useState<ProfileData[]>([]);
  const [genUserId, setGenUserId] = useState('');
  const [genType, setGenType] = useState<'deposit' | 'withdraw'>('deposit');
  const [genAmount, setGenAmount] = useState('');
  const [genCrypto, setGenCrypto] = useState('USDT-TRC20');
  const [genDate, setGenDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [genTime, setGenTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [userSearch, setUserSearch] = useState('');
  const [depositAddrs, setDepositAddrs] = useState<DepositWalletAddresses>(getWalletAddresses());
  const [userWallets, setUserWallets] = useState<Array<{ id: string; label: string; crypto: string; address: string }>>([]);
  const [genWalletMode, setGenWalletMode] = useState<'saved' | 'manual'>('saved');
  const [genSelectedWalletId, setGenSelectedWalletId] = useState('');
  const [genManualWallet, setGenManualWallet] = useState('');

  useEffect(() => {
    loadTransactions().then(setTransactions);
    fetchAllProfiles().then(setAllProfiles);
    fetchWalletAddressesFromCloud().then(setDepositAddrs).catch(error => {
      console.error('Unable to load deposit wallet addresses:', error);
      toast.error('Unable to load deposit wallet addresses');
    });

    const channel = supabase
      .channel('admin-payments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        loadTransactions().then(setTransactions);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings', filter: 'key=eq.wallet_addresses' }, () => {
        fetchWalletAddressesFromCloud().then(setDepositAddrs).catch(error => {
          console.error('Unable to refresh deposit wallet addresses:', error);
          toast.error('Unable to refresh deposit wallet addresses');
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Load selected user's saved wallets when generating a withdraw
  useEffect(() => {
    if (!genUserId || genType !== 'withdraw') { setUserWallets([]); return; }
    supabase.from('user_wallets').select(USER_WALLET_COLUMNS).eq('user_id', genUserId).then(({ data }) => {
      const list = (data || []).map((w: any) => ({ id: w.id, label: w.label, crypto: w.crypto, address: w.address }));
      setUserWallets(list);
      setGenSelectedWalletId('');
      setGenWalletMode(list.length ? 'saved' : 'manual');
    });
  }, [genUserId, genType]);

  // Resolve crypto -> deposit address (for deposit history)
  const getDepositAddressForCrypto = (crypto: string): string => {
    const c = crypto.toUpperCase();
    if (c === 'BTC') return depositAddrs.btc || '';
    if (c === 'ETH') return depositAddrs.eth || '';
    if (c === 'BNB') return depositAddrs.bnb || '';
    if (c === 'USDT-TRC20' || c === 'USDT_TRC' || c === 'USDT') return depositAddrs.usdt_trc || '';
    if (c === 'USDT-ERC20' || c === 'USDT_ERC') return depositAddrs.usdt_erc || '';
    return '';
  };

  const handleGenerate = async () => {
    const profile = allProfiles.find(p => p.user_id === genUserId);
    if (!profile) { toast.error('Select a user'); return; }
    const amt = parseFloat(genAmount);
    if (!amt || amt <= 0) { toast.error('Enter a valid amount'); return; }
    let walletAddress = '';
    if (genType === 'deposit') {
      walletAddress = getDepositAddressForCrypto(genCrypto);
      if (!walletAddress) { toast.error(`No deposit address configured for ${genCrypto}`); return; }
    } else {
      if (genWalletMode === 'saved') {
        const w = userWallets.find(x => x.id === genSelectedWalletId);
        if (!w) { toast.error('Select a saved wallet or switch to manual'); return; }
        walletAddress = w.address;
      } else {
        if (!genManualWallet.trim()) { toast.error('Enter a wallet address'); return; }
        walletAddress = genManualWallet.trim();
      }
    }
    const created = await addTransaction({
      userId: profile.user_id,
      userName: profile.name || profile.username || profile.email,
      type: genType,
      crypto: genCrypto,
      amount: amt,
      status: 'approved',
      tracking: '',
      date: `${genDate} ${genTime}`,
      txHash: '0x' + Math.random().toString(16).slice(2, 12).padEnd(10, '0'),
      walletAddress,
      proofImage: '',
    });
    if (!created) { toast.error('Failed to generate history'); return; }
    toast.success(`${genType === 'deposit' ? 'Deposit' : 'Withdrawal'} history generated`);
    setGenerateOpen(false);
    setGenAmount(''); setGenUserId(''); setUserSearch('');
    setGenSelectedWalletId(''); setGenManualWallet('');
    refresh();
  };

  const refresh = () => loadTransactions().then(setTransactions);

  const filtered = transactions.filter(tx => {
    if (!search) return true;
    return tx.userName.toLowerCase().includes(search.toLowerCase()) || tx.id.includes(search);
  });

  // New = pending or under_review (not yet approved/rejected)
  const newTxs = useMemo(
    () => filtered.filter(t => t.status === 'pending' || t.status === 'under_review'),
    [filtered]
  );
  // Completed = approved or rejected, of the chosen type
  const completedOfType = useMemo(
    () => filtered.filter(t => (t.status === 'approved' || t.status === 'rejected') && t.type === completedType),
    [filtered, completedType]
  );
  // Group completed by user
  const completedUsers = useMemo(() => {
    const map = new Map<string, { userId: string; userName: string; count: number; total: number }>();
    for (const t of completedOfType) {
      const cur = map.get(t.userId) || { userId: t.userId, userName: t.userName, count: 0, total: 0 };
      cur.count += 1;
      cur.total += t.amount || 0;
      cur.userName = t.userName;
      map.set(t.userId, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.userName.localeCompare(b.userName));
  }, [completedOfType]);
  const userHistory = useMemo(
    () => completedOfType.filter(t => t.userId === selectedUserId),
    [completedOfType, selectedUserId]
  );

  const handleApprove = async (tx: Transaction) => {
    if (!await updateTransaction(tx.id, { status: 'approved' })) {
      toast.error('Transaction approval could not be saved.');
      return;
    }
    if (tx.type === 'upgrade' && tx.upgradeTo) {
      const targetLevel = tx.upgradeTo.toLowerCase() as MembershipLevel;
      const { data: profile, error: profileError } = await supabase.from('profiles').select('user_id').eq('user_id', tx.userId).single();
      if (profileError || !profile) {
        await updateTransaction(tx.id, { status: 'pending' });
        refresh();
        toast.error(`Upgrade approval failed: ${profileError?.message || 'User profile not found'}`);
        return;
      }
      const { error: updateError } = await supabase.from('profiles').update({ membership: targetLevel }).eq('user_id', tx.userId);
      if (updateError) {
        await updateTransaction(tx.id, { status: 'pending' });
        refresh();
        toast.error(`User membership could not be updated: ${updateError.message}`);
        return;
      }
      const users = getRegisteredUsers();
      const uIdx = users.findIndex(u => u.id === tx.userId);
      if (uIdx !== -1) { users[uIdx].membership = targetLevel; saveRegisteredUsers(users); }
      else {
        const accounts = getTrainingAccounts();
        const tIdx = accounts.findIndex(t => t.id === tx.userId);
        if (tIdx !== -1) { accounts[tIdx].membership = targetLevel; saveTrainingAccounts(accounts); }
      }
      await clearUpgradeTarget(tx.userId);
      const requests = getUpgradeRequests();
      const req = requests.find(r => r.userId === tx.userId && r.status === 'pending');
      if (req) await updateUpgradeRequest(req.id, { status: 'approved' });
    }
    if (tx.type === 'deposit') {
      // Auto-credit deposit and clear any negative balance state
      const profile = await fetchProfile(tx.userId);
      if (!profile) {
        await updateTransaction(tx.id, { status: 'pending' });
        refresh();
        toast.error('Deposit approval failed: user profile could not be loaded.');
        return;
      }
      const currentBal = profile?.balance ?? 0;
      const onHold = profile?.on_hold_balance ?? 0;
      const newBal = currentBal + (tx.amount || 0) + onHold;
      const updated = await adminUpdateProfile(tx.userId, {
        balance: newBal,
        on_hold_balance: 0,
        negative_cleared: true,
      });
      if (!updated) {
        await updateTransaction(tx.id, { status: 'pending' });
        refresh();
        toast.error('Deposit was not credited because the balance update failed.');
        return;
      }
      clearPendingProduct(tx.userId);
      clearHoldAmount(tx.userId);
      clearNegativeFlag(tx.userId);
    }
    if (tx.type === 'withdraw') {
      // Deduct withdrawal amount from user's balance immediately on approval
      const profile = await fetchProfile(tx.userId);
      if (!profile) {
        await updateTransaction(tx.id, { status: 'pending' });
        refresh();
        toast.error('Withdrawal approval failed: user profile could not be loaded.');
        return;
      }
      const currentBal = profile?.balance ?? 0;
      const newBal = currentBal - (tx.amount || 0);
      if (!await adminUpdateProfile(tx.userId, { balance: newBal })) {
        await updateTransaction(tx.id, { status: 'pending' });
        refresh();
        toast.error('Withdrawal could not be applied to the user balance.');
        return;
      }
    }
    refresh();
    toast.success(`Transaction ${tx.id.slice(-6)} approved${tx.type === 'upgrade' ? ' — user upgraded!' : ''}`);
  };

  const handleReject = async (tx: Transaction) => {
    if (!await updateTransaction(tx.id, { status: 'rejected' })) { toast.error('Transaction rejection could not be saved.'); return; }
    refresh();
    toast.success(`Transaction ${tx.id.slice(-6)} rejected`);
  };

  const handlePending = async (tx: Transaction) => {
    if (!await updateTransaction(tx.id, { status: 'pending' })) { toast.error('Transaction status could not be saved.'); return; }
    refresh();
    toast.success(`Transaction ${tx.id.slice(-6)} set to pending`);
  };

  const handleDelete = async (tx: Transaction) => {
    if (!await deleteTransaction(tx.id)) { toast.error('Transaction could not be deleted.'); return; }
    refresh();
    toast.success('Transaction deleted');
  };

  const handleTrackingSave = async () => {
    if (!trackingDialog) return;
    if (!await updateTransaction(trackingDialog.id, { status: trackingStatus, tracking: trackingNote || trackingDialog.tracking })) {
      toast.error('Tracking could not be saved.');
      return;
    }
    refresh();
    toast.success('Tracking updated');
    setTrackingDialog(null);
  };

  const handleBack = () => {
    if (view === 'index') return navigate('/admin');
    if (view === 'new' || view === 'completed') return setView('index');
    if (view === 'completed-list') return setView('completed');
    if (view === 'user-history') return setView('completed-list');
  };

  const headerTitle =
    view === 'index' ? 'Payment Management'
    : view === 'new' ? 'New Transactions'
    : view === 'completed' ? 'Completed'
    : view === 'completed-list' ? (completedType === 'deposit' ? 'Deposit History' : 'Withdraw History')
    : `${selectedUserName} — ${completedType === 'deposit' ? 'Deposits' : 'Withdrawals'}`;

  const headerCount =
    view === 'new' ? newTxs.length
    : view === 'completed-list' ? completedUsers.length
    : view === 'user-history' ? userHistory.length
    : transactions.length;

  const renderTxList = (list: Transaction[]) => (
    list.length === 0 ? (
      <div className="rounded-xl border bg-card p-12 text-center">
        <Clock className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-sm text-muted-foreground">No transactions found</p>
      </div>
    ) : (
      <div className="space-y-3">
        {list.map(tx => {
            const si = statusConfig[tx.status] || statusConfig.pending;
            const StatusIcon = si.icon;
            return (
              <div key={tx.id} className="rounded-xl border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-bold">{tx.userName}</p>
                      <Badge variant="outline" className={`text-[10px] gap-1 ${si.className}`}>
                        <StatusIcon className="h-3 w-3" /> {si.label}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px] capitalize">{tx.type}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>{tx.crypto}</span>
                      <span className="font-mono">ID: ...{tx.id.slice(-8)}</span>
                      <span>{tx.date}</span>
                      {tx.tracking && <span className="text-primary">Tracking: {tx.tracking}</span>}
                    </div>
                  </div>
                  <p className={`text-lg font-bold font-display shrink-0 ${tx.type === 'deposit' || tx.type === 'upgrade' ? 'text-green-600' : 'text-orange-500'}`}>
                    {tx.type === 'withdraw' ? '-' : '+'}${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                </div>

                <div className="flex items-center gap-2 mt-3 pt-3 border-t flex-wrap">
                  <Button size="sm" variant="ghost" className="text-xs gap-1" onClick={() => setViewTx(tx)}>
                    <Eye className="h-3.5 w-3.5" /> View
                  </Button>
                  {tx.status !== 'approved' && (
                    <Button size="sm" variant="ghost" className="text-xs gap-1 text-green-600 hover:text-green-700 hover:bg-green-50" onClick={() => handleApprove(tx)}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                  )}
                  {tx.status !== 'approved' && tx.status !== 'rejected' && (
                    <>
                      <Button size="sm" variant="ghost" className="text-xs gap-1 text-destructive hover:bg-destructive/10" onClick={() => handleReject(tx)}>
                        <XCircle className="h-3.5 w-3.5" /> Decline
                      </Button>
                      {tx.status !== 'pending' && (
                        <Button size="sm" variant="ghost" className="text-xs gap-1 text-yellow-600 hover:bg-yellow-50" onClick={() => handlePending(tx)}>
                          <Clock className="h-3.5 w-3.5" /> Pending
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="text-xs gap-1" onClick={() => { setTrackingDialog(tx); setTrackingStatus(tx.status); setTrackingNote(tx.tracking); }}>
                        <RotateCcw className="h-3.5 w-3.5" /> Tracking
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="ghost" className="text-xs gap-1 text-destructive hover:bg-destructive/10 ml-auto" onClick={() => handleDelete(tx)}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </div>
            );
        })}
      </div>
    )
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={handleBack}><ArrowLeft className="h-5 w-5" /></Button>
        <h1 className="font-display text-xl font-bold">{headerTitle}</h1>
        <Badge variant="secondary" className="ml-auto">{headerCount} {view === 'completed-list' ? 'Users' : 'Total'}</Badge>
        {view === 'index' && (
          <Button size="sm" onClick={() => setGenerateOpen(true)} className="gap-1">
            <FilePlus2 className="h-4 w-4" /> Generate History
          </Button>
        )}
      </div>

      {view === 'index' && (
        <div className="grid sm:grid-cols-2 gap-4">
          <button
            onClick={() => setView('new')}
            className="group rounded-xl border bg-card hover:bg-accent/50 transition p-6 text-left flex items-center gap-4"
          >
            <div className="h-12 w-12 rounded-lg bg-yellow-500/10 text-yellow-600 flex items-center justify-center">
              <Inbox className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h2 className="font-display font-bold">New</h2>
              <p className="text-xs text-muted-foreground">Pending requests awaiting review</p>
            </div>
            <Badge>{newTxs.length}</Badge>
            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition" />
          </button>
          <button
            onClick={() => setView('completed')}
            className="group rounded-xl border bg-card hover:bg-accent/50 transition p-6 text-left flex items-center gap-4"
          >
            <div className="h-12 w-12 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center">
              <Archive className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h2 className="font-display font-bold">Completed</h2>
              <p className="text-xs text-muted-foreground">Approved & rejected transaction history</p>
            </div>
            <Badge variant="secondary">{transactions.filter(t => t.status === 'approved' || t.status === 'rejected').length}</Badge>
            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition" />
          </button>
        </div>
      )}

      {view === 'completed' && (
        <div className="grid sm:grid-cols-2 gap-4">
          <button
            onClick={() => { setCompletedType('deposit'); setView('completed-list'); }}
            className="group rounded-xl border bg-card hover:bg-accent/50 transition p-6 text-left flex items-center gap-4"
          >
            <div className="h-12 w-12 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center">
              <ArrowDownToLine className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h2 className="font-display font-bold">Deposited</h2>
              <p className="text-xs text-muted-foreground">Completed deposit history by user</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition" />
          </button>
          <button
            onClick={() => { setCompletedType('withdraw'); setView('completed-list'); }}
            className="group rounded-xl border bg-card hover:bg-accent/50 transition p-6 text-left flex items-center gap-4"
          >
            <div className="h-12 w-12 rounded-lg bg-orange-500/10 text-orange-600 flex items-center justify-center">
              <ArrowUpFromLine className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h2 className="font-display font-bold">Withdraw</h2>
              <p className="text-xs text-muted-foreground">Completed withdrawal history by user</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition" />
          </button>
        </div>
      )}

      {(view === 'new' || view === 'completed-list' || view === 'user-history') && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name or transaction ID..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
      )}

      {view === 'new' && renderTxList(newTxs)}
      {view === 'user-history' && renderTxList(userHistory)}

      {view === 'completed-list' && (
        completedUsers.length === 0 ? (
          <div className="rounded-xl border bg-card p-12 text-center">
            <UserIcon className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No completed {completedType === 'deposit' ? 'deposits' : 'withdrawals'} yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {completedUsers
              .filter(u => !search || u.userName.toLowerCase().includes(search.toLowerCase()))
              .map(u => (
              <button
                key={u.userId}
                onClick={() => { setSelectedUserId(u.userId); setSelectedUserName(u.userName); setView('user-history'); }}
                className="w-full group rounded-xl border bg-card hover:bg-accent/50 transition p-4 text-left flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                  {(u.userName || '?').charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{u.userName}</p>
                  <p className="text-xs text-muted-foreground">{u.count} {completedType === 'deposit' ? 'deposit' : 'withdrawal'}{u.count === 1 ? '' : 's'}</p>
                </div>
                <p className={`text-sm font-bold font-display ${completedType === 'deposit' ? 'text-green-600' : 'text-orange-500'}`}>
                  {completedType === 'withdraw' ? '-' : '+'}${u.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition" />
              </button>
            ))}
          </div>
        )
      )}

      {/* View Transaction Dialog */}
      <Dialog open={!!viewTx} onOpenChange={() => setViewTx(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>Full details of this transaction.</DialogDescription>
          </DialogHeader>
          {viewTx && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-xs text-muted-foreground">User</p><p className="font-semibold">{viewTx.userName}</p></div>
                <div><p className="text-xs text-muted-foreground">Type</p><p className="font-semibold capitalize">{viewTx.type}</p></div>
                <div><p className="text-xs text-muted-foreground">Crypto</p><p className="font-semibold">{viewTx.crypto}</p></div>
                <div><p className="text-xs text-muted-foreground">Amount</p><p className="font-semibold">${viewTx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p>
                  <Badge variant="outline" className={`text-[10px] gap-1 ${statusConfig[viewTx.status]?.className || ''}`}>
                    {statusConfig[viewTx.status]?.label || viewTx.status}
                  </Badge>
                </div>
                <div><p className="text-xs text-muted-foreground">Date</p><p className="font-semibold">{viewTx.date}</p></div>
                <div className="col-span-2"><p className="text-xs text-muted-foreground">TX Hash</p><p className="font-mono text-xs break-all">{viewTx.txHash}</p></div>
                {viewTx.walletAddress && (
                  <div className="col-span-2"><p className="text-xs text-muted-foreground">Wallet Address</p><p className="font-mono text-xs break-all">{viewTx.walletAddress}</p></div>
                )}
                {viewTx.tracking && (
                  <div className="col-span-2"><p className="text-xs text-muted-foreground">Tracking</p><p className="font-semibold text-primary">{viewTx.tracking}</p></div>
                )}
              </div>
              {viewTx.proofImage && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Proof of Payment</p>
                  <div className="rounded-lg border overflow-hidden">
                    <img src={viewTx.proofImage} alt="Proof" className="w-full max-h-64 object-contain bg-muted" />
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Generate History Dialog */}
      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Transaction History</DialogTitle>
            <DialogDescription>Create a deposit or withdrawal record for a user. Appears instantly in their wallet history.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <Select value={genType} onValueChange={(v: 'deposit' | 'withdraw') => setGenType(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="deposit">Deposit</SelectItem>
                  <SelectItem value="withdraw">Withdrawal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Search User</Label>
              <Input placeholder="Name, username or email..." value={userSearch} onChange={e => setUserSearch(e.target.value)} />
              <div className="max-h-40 overflow-auto rounded-md border bg-card">
                {allProfiles
                  .filter(p => !isAdminRole(p.role) && p.email.toLowerCase() !== SUPER_ADMIN_EMAIL)
                  .filter(p => !userSearch || `${p.name} ${p.username} ${p.email}`.toLowerCase().includes(userSearch.toLowerCase()))
                  .slice(0, 30)
                  .map(p => (
                    <button
                      key={p.user_id}
                      type="button"
                      onClick={() => setGenUserId(p.user_id)}
                      className={`w-full text-left px-3 py-2 text-xs hover:bg-accent ${genUserId === p.user_id ? 'bg-accent font-semibold' : ''}`}
                    >
                      {p.name || p.username} <span className="text-muted-foreground">({p.email})</span>
                    </button>
                  ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Amount (USD)</Label>
                <Input type="number" min="0" step="0.01" value={genAmount} onChange={e => setGenAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Crypto</Label>
                <Select value={genCrypto} onValueChange={setGenCrypto}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USDT-TRC20">USDT (TRC-20)</SelectItem>
                    <SelectItem value="USDT-ERC20">USDT (ERC-20)</SelectItem>
                    <SelectItem value="BTC">BTC</SelectItem>
                    <SelectItem value="ETH">ETH</SelectItem>
                    <SelectItem value="BNB">BNB</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Date</Label>
                <Input type="date" value={genDate} onChange={e => setGenDate(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Time</Label>
                <Input type="time" value={genTime} onChange={e => setGenTime(e.target.value)} />
              </div>
            </div>

            {genType === 'deposit' && (
              <div className="space-y-1">
                <Label className="text-xs">Deposit Address ({genCrypto})</Label>
                <Input value={getDepositAddressForCrypto(genCrypto)} readOnly className="font-mono text-xs bg-muted" />
                <p className="text-[10px] text-muted-foreground">Auto-filled from platform wallet for the selected crypto.</p>
              </div>
            )}

            {genType === 'withdraw' && (
              <div className="space-y-2 rounded-md border p-3 bg-muted/30">
                <div className="flex items-center gap-2">
                  <Label className="text-xs">Withdrawal Wallet</Label>
                  <div className="ml-auto flex gap-1">
                    <Button type="button" size="sm" variant={genWalletMode === 'saved' ? 'default' : 'ghost'} className="h-7 text-xs" onClick={() => setGenWalletMode('saved')}>User's Saved</Button>
                    <Button type="button" size="sm" variant={genWalletMode === 'manual' ? 'default' : 'ghost'} className="h-7 text-xs" onClick={() => setGenWalletMode('manual')}>Manual</Button>
                  </div>
                </div>
                {genWalletMode === 'saved' ? (
                  userWallets.length === 0 ? (
                    <p className="text-xs text-muted-foreground">This user has no saved wallets. Switch to Manual to enter one.</p>
                  ) : (
                    <Select value={genSelectedWalletId} onValueChange={setGenSelectedWalletId}>
                      <SelectTrigger><SelectValue placeholder="Select user's wallet" /></SelectTrigger>
                      <SelectContent>
                        {userWallets.map(w => (
                          <SelectItem key={w.id} value={w.id}>
                            {w.label} ({w.crypto}) — {w.address.slice(0, 10)}...{w.address.slice(-6)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )
                ) : (
                  <Input placeholder="Enter wallet address" value={genManualWallet} onChange={e => setGenManualWallet(e.target.value)} className="font-mono text-xs" />
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setGenerateOpen(false)}>Cancel</Button>
            <Button onClick={handleGenerate}>Generate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tracking Update Dialog */}
      <Dialog open={!!trackingDialog} onOpenChange={() => setTrackingDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Update Tracking</DialogTitle>
            <DialogDescription>Set payment status and tracking info for {trackingDialog?.userName}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select value={trackingStatus} onValueChange={(v: Transaction['status']) => setTrackingStatus(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="under_review">Under Review</SelectItem>
                  <SelectItem value="approved">Successful</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tracking Note</Label>
              <Input value={trackingNote} onChange={e => setTrackingNote(e.target.value)} placeholder="e.g. Payment confirmed on blockchain" />
            </div>
          </div>
          <DialogFooter>
            <Button className="w-full" onClick={handleTrackingSave}>Save Tracking</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
