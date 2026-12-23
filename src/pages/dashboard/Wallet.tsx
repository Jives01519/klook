// Wallet page
import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getWalletAddresses, fetchWalletAddressesFromCloud, type DepositWalletAddresses } from '@/lib/userStore';
import { addTransaction, loadTransactions, type Transaction } from '@/lib/transactionStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Wallet, ArrowDownToLine, ArrowUpFromLine, Copy, CheckCircle2, Clock, XCircle, Upload, Plus, Trash2, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { fetchProfile, type ProfileData } from '@/lib/profileStore';
import { useLocation, useNavigate } from 'react-router-dom';

const buildCryptoOptions = (addrs: DepositWalletAddresses) => {
  return [
    { id: 'btc', name: 'Bitcoin (BTC)', symbol: 'BTC', address: addrs.btc, icon: '₿' },
    { id: 'eth', name: 'Ethereum (ETH)', symbol: 'ETH', address: addrs.eth, icon: 'Ξ' },
    { id: 'usdt_trc', name: 'USDT (TRC-20)', symbol: 'USDT', address: addrs.usdt_trc, icon: '₮' },
    { id: 'usdt_erc', name: 'USDT (ERC-20)', symbol: 'USDT', address: addrs.usdt_erc, icon: '₮' },
    { id: 'bnb', name: 'BNB (BSC)', symbol: 'BNB', address: addrs.bnb, icon: '◆' },
  ];
};

const statusConfig: Record<string, { icon: typeof CheckCircle2; color: string; label: string }> = {
  approved: { icon: CheckCircle2, color: 'text-green-500', label: 'Completed' },
  pending: { icon: Clock, color: 'text-yellow-500', label: 'Pending' },
  under_review: { icon: RotateCcw, color: 'text-blue-500', label: 'Under Review' },
  rejected: { icon: XCircle, color: 'text-destructive', label: 'Rejected' },
};

interface SavedWallet {
  id: string;
  label: string;
  crypto: string;
  address: string;
}

const USER_WALLET_COLUMNS = 'id,label,crypto,address';

export default function WalletPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const view: 'main' | 'deposit' | 'withdraw' =
    location.pathname === '/dashboard/wallet/deposit' || location.pathname === '/dashboard/wallet/deposit/history'
      ? 'deposit'
      : location.pathname === '/dashboard/wallet/withdraw' || location.pathname === '/dashboard/wallet/withdraw/history'
        ? 'withdraw'
        : 'main';
  const historyType: 'all' | 'deposit' | 'withdraw' =
    location.pathname === '/dashboard/wallet/deposit/history'
      ? 'deposit'
      : location.pathname === '/dashboard/wallet/withdraw/history'
        ? 'withdraw'
        : 'all';
  const isHistoryPage = location.pathname.endsWith('/history');
  const [cloudProfile, setCloudProfile] = useState<ProfileData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [walletAddrs, setWalletAddrs] = useState<DepositWalletAddresses>(getWalletAddresses());

  // Deposit state
  const [depositCrypto, setDepositCrypto] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Withdraw state
  const [withdrawCrypto, setWithdrawCrypto] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [selectedSavedWallet, setSelectedSavedWallet] = useState('');
  const [txPasswordPrompt, setTxPasswordPrompt] = useState(false);
  const [txPasswordInput, setTxPasswordInput] = useState('');

  // Saved wallets
  const [savedWallets, setSavedWallets] = useState<SavedWallet[]>([]);
  const [addWalletOpen, setAddWalletOpen] = useState(false);
  const [newWalletLabel, setNewWalletLabel] = useState('');
  const [newWalletCrypto, setNewWalletCrypto] = useState('');
  const [newWalletAddress, setNewWalletAddress] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    const [profile, txs] = await Promise.all([
      fetchProfile(user.id),
      loadTransactions(),
    ]);
    if (profile) setCloudProfile(profile);
    setTransactions(txs.filter(t => t.userId === user.id));
  }, [user]);

  useEffect(() => {
    loadData();

    if (!user) return;
    // Load admin-controlled deposit wallet addresses
    fetchWalletAddressesFromCloud().then(setWalletAddrs).catch(error => {
      console.error('Unable to load deposit wallet addresses:', error);
      toast.error('Unable to load deposit wallet addresses');
    });
    // Load user's saved wallets from cloud
    supabase.from('user_wallets').select(USER_WALLET_COLUMNS).eq('user_id', user.id).then(({ data }) => {
      if (data) setSavedWallets(data.map((w: any) => ({ id: w.id, label: w.label, crypto: w.crypto, address: w.address })));
    });
    const channel = supabase
      .channel(`wallet-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `user_id=eq.${user.id}` }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings', filter: 'key=eq.wallet_addresses' }, () => {
        fetchWalletAddressesFromCloud().then(setWalletAddrs).catch(error => {
          console.error('Unable to refresh deposit wallet addresses:', error);
          toast.error('Unable to refresh deposit wallet addresses');
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_wallets', filter: `user_id=eq.${user.id}` }, async () => {
        const { data } = await supabase.from('user_wallets').select(USER_WALLET_COLUMNS).eq('user_id', user.id);
        if (data) setSavedWallets(data.map((w: any) => ({ id: w.id, label: w.label, crypto: w.crypto, address: w.address })));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, loadData]);

  if (!user) return null;

  const balance = cloudProfile?.balance ?? 0;
  const userTxPassword = cloudProfile?.transaction_password ?? '';
  const cryptoOptions = buildCryptoOptions(walletAddrs);
  const depositCryptoData = cryptoOptions.find(c => c.id === depositCrypto);

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast.success('Wallet address copied!');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { toast.error('File must be under 5MB'); return; }
      setProofFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setProofPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleDeposit = () => {
    if (!depositCrypto || !depositAmount || !proofFile) {
      toast.error('Please fill all fields and upload proof of payment');
      return;
    }
    const cryptoData = cryptoOptions.find(c => c.id === depositCrypto);
    addTransaction({
      id: Date.now().toString(),
      userId: user.id,
      userName: user.name,
      type: 'deposit',
      crypto: cryptoData?.name || depositCrypto,
      amount: parseFloat(depositAmount),
      status: 'pending',
      tracking: '',
      date: new Date().toISOString().split('T')[0],
      txHash: `0x${Math.random().toString(16).slice(2, 14)}`,
      proofImage: proofPreview || undefined,
    });
    toast.success('Deposit request submitted!');
    setDepositAmount(''); setDepositCrypto(''); setProofFile(null); setProofPreview(null);
    navigate('/dashboard/balance');
    loadData();
  };

  const handleWithdrawClick = () => {
    if (!withdrawCrypto || !withdrawAmount || !selectedSavedWallet) {
      toast.error('Please fill all fields and select a wallet');
      return;
    }
    setTxPasswordInput('');
    setTxPasswordPrompt(true);
  };

  const handleWithdrawConfirm = () => {
    if (txPasswordInput !== userTxPassword) {
      toast.error('Invalid transaction password');
      return;
    }
    const cryptoData = cryptoOptions.find(c => c.id === withdrawCrypto);
    const wallet = savedWallets.find(w => w.id === selectedSavedWallet);
    addTransaction({
      id: Date.now().toString(),
      userId: user.id,
      userName: user.name,
      type: 'withdraw',
      crypto: cryptoData?.name || withdrawCrypto,
      amount: parseFloat(withdrawAmount),
      status: 'pending',
      tracking: '',
      date: new Date().toISOString().split('T')[0],
      txHash: `0x${Math.random().toString(16).slice(2, 14)}`,
      walletAddress: wallet?.address,
    });
    toast.success('Withdrawal request submitted!');
    setWithdrawAmount(''); setWithdrawCrypto(''); setSelectedSavedWallet('');
    setTxPasswordPrompt(false); setTxPasswordInput('');
    navigate('/dashboard/wallet/withdraw');
    loadData();
  };

  const handleAddWallet = async () => {
    if (!newWalletLabel || !newWalletCrypto || !newWalletAddress) {
      toast.error('Please fill all wallet fields');
      return;
    }
    const { data, error } = await supabase.from('user_wallets').insert({
      user_id: user.id,
      label: newWalletLabel,
      crypto: newWalletCrypto,
      address: newWalletAddress,
    }).select(USER_WALLET_COLUMNS).single();
    if (error || !data) { toast.error('Failed to save wallet'); return; }
    setSavedWallets(prev => [...prev, { id: data.id, label: data.label, crypto: data.crypto, address: data.address }]);
    toast.success('Wallet saved!');
    setNewWalletLabel(''); setNewWalletCrypto(''); setNewWalletAddress('');
    setAddWalletOpen(false);
  };

  const handleDeleteWallet = async (id: string) => {
    await supabase.from('user_wallets').delete().eq('id', id);
    setSavedWallets(prev => prev.filter(w => w.id !== id));
    toast.success('Wallet removed');
  };

  // ──── TRANSACTION HISTORY VIEW ────
  if (isHistoryPage) {
    const filteredTransactions = transactions
      .filter(tx => historyType === 'all' || tx.type === historyType)
      .sort((a, b) => {
        const toTime = (d?: string) => d ? Date.parse(d.replace(' ', 'T')) : 0;
        return (toTime(b.date) - toTime(a.date));
      });
    const title = historyType === 'deposit'
      ? 'Deposit Transaction History'
      : historyType === 'withdraw'
        ? 'Withdraw Transaction History'
        : 'Transaction History';
    const backPath = historyType === 'deposit'
      ? '/dashboard/wallet/deposit'
      : historyType === 'withdraw'
        ? '/dashboard/wallet/withdraw'
        : '/dashboard/balance';

    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate(backPath)}>← Back</Button>
          <h1 className="font-display text-xl font-black">{title}</h1>
        </div>
        <div className="rounded-xl border-2 p-4">
          {filteredTransactions.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">No transactions yet.</p>
          ) : (
            <div className="space-y-2">
              {filteredTransactions.map(tx => {
                const statusInfo = statusConfig[tx.status] || statusConfig.pending;
                const StatusIcon = statusInfo.icon;
                return (
                  <div key={tx.id} className="flex items-center justify-between py-2.5 border-b last:border-0">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tx.type === 'deposit' ? 'bg-primary/10' : 'bg-accent/10'}`}>
                        {tx.type === 'deposit'
                          ? <ArrowDownToLine className="h-3.5 w-3.5 text-primary" />
                          : <ArrowUpFromLine className="h-3.5 w-3.5 text-accent" />}
                      </div>
                      <div>
                        <p className="text-xs font-bold capitalize">{tx.type}</p>
                        <p className="text-[10px] text-muted-foreground">{tx.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold">{tx.type === 'deposit' ? '+' : '-'}${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      <StatusIcon className={`h-3.5 w-3.5 ${statusInfo.color}`} />
                      <span className={`text-[10px] font-medium ${statusInfo.color}`}>{statusInfo.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ──── DEPOSIT VIEW ────
  if (view === 'deposit') {
    return (
      <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard/balance')}>← Back</Button>
          <h1 className="font-display text-2xl font-bold">Deposit Crypto</h1>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto border-2 font-bold"
            onClick={() => navigate('/dashboard/wallet/deposit/history')}
          >
            Transaction History
          </Button>
        </div>

        <div className="rounded-xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/15 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center border-2 border-primary/20">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Available Balance</p>
              <p className="text-2xl font-black font-display">${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </div>

        <Card className="card-elevated">
          <CardContent className="pt-6 space-y-5">
            <div className="space-y-2">
              <Label>Select Cryptocurrency</Label>
              <Select value={depositCrypto} onValueChange={setDepositCrypto}>
                <SelectTrigger><SelectValue placeholder="Choose a cryptocurrency" /></SelectTrigger>
                <SelectContent>
                  {cryptoOptions.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="flex items-center gap-2"><span className="text-lg">{c.icon}</span> {c.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {depositCryptoData && (
              <div className="space-y-2">
                <Label>Deposit Address ({depositCryptoData.symbol})</Label>
                <div className="flex items-center gap-2">
                  <Input readOnly value={depositCryptoData.address} className="font-mono text-xs bg-muted" />
                  <Button variant="outline" size="icon" onClick={() => handleCopyAddress(depositCryptoData.address)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Send only <strong>{depositCryptoData.symbol}</strong> to this address.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Amount (USD equivalent)</Label>
              <Input type="number" placeholder="Enter amount" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} min="1" />
            </div>

            <div className="space-y-2">
              <Label>Proof of Payment</Label>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              {proofPreview ? (
                <div className="relative rounded-lg border overflow-hidden">
                  <img src={proofPreview} alt="Proof" className="w-full max-h-48 object-contain bg-muted" />
                  <Button variant="secondary" size="sm" className="absolute top-2 right-2" onClick={() => { setProofFile(null); setProofPreview(null); }}>Remove</Button>
                </div>
              ) : (
                <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/[0.02] transition-colors">
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm font-medium text-muted-foreground">Click to upload screenshot</p>
                  <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                </div>
              )}
            </div>

            <Button onClick={handleDeposit} className="w-full" size="lg">
              <ArrowDownToLine className="h-4 w-4 mr-2" /> Submit Deposit Request
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ──── WITHDRAW VIEW ────
  if (view === 'withdraw') {
    return (
      <div className="space-y-5 animate-fade-in max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold">Withdraw Crypto</h1>
          <div className="flex items-center gap-2">
            <Dialog open={addWalletOpen} onOpenChange={setAddWalletOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1 border-2 font-bold">
                  <Plus className="h-4 w-4" /> Add Wallet
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="font-display">Add New Wallet</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>Wallet Label</Label>
                    <Input placeholder="e.g. My USDT Wallet" value={newWalletLabel} onChange={e => setNewWalletLabel(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Cryptocurrency</Label>
                    <Select value={newWalletCrypto} onValueChange={setNewWalletCrypto}>
                      <SelectTrigger><SelectValue placeholder="Select crypto" /></SelectTrigger>
                      <SelectContent>
                        {cryptoOptions.map(c => (
                          <SelectItem key={c.id} value={c.id}>
                            <span className="flex items-center gap-2"><span>{c.icon}</span> {c.name}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Wallet Address</Label>
                    <Input placeholder="Enter wallet address" value={newWalletAddress} onChange={e => setNewWalletAddress(e.target.value)} className="font-mono text-xs" />
                  </div>
                  <Button onClick={handleAddWallet} className="w-full">Save Wallet</Button>
                </div>
              </DialogContent>
            </Dialog>
            <Button
              variant="outline"
              size="sm"
              className="border-2 font-bold text-primary"
              onClick={() => navigate('/dashboard/wallet/withdraw/history')}
            >
              Transaction History
            </Button>
          </div>
        </div>

        <Card className="card-elevated max-w-3xl">
          <CardContent className="pt-6 space-y-5">
            <div className="space-y-2">
              <Label>Select Cryptocurrency</Label>
              <Select value={withdrawCrypto} onValueChange={setWithdrawCrypto}>
                <SelectTrigger><SelectValue placeholder="Choose a cryptocurrency" /></SelectTrigger>
                <SelectContent>
                  {cryptoOptions.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="flex items-center gap-2"><span className="text-lg">{c.icon}</span> {c.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Select Saved Wallet</Label>
              <Select value={selectedSavedWallet} onValueChange={setSelectedSavedWallet}>
                <SelectTrigger><SelectValue placeholder="Choose a saved wallet" /></SelectTrigger>
                <SelectContent>
                  {savedWallets.filter(w => !withdrawCrypto || w.crypto === withdrawCrypto).length === 0 ? (
                    <div className="p-3 text-sm text-muted-foreground text-center">No saved wallets for this crypto</div>
                  ) : (
                    savedWallets.filter(w => !withdrawCrypto || w.crypto === withdrawCrypto).map(w => (
                      <SelectItem key={w.id} value={w.id}>
                        <span className="flex flex-col">
                          <span className="font-medium">{w.label}</span>
                          <span className="text-xs text-muted-foreground font-mono">{w.address}</span>
                        </span>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Amount (USD)</Label>
              <Input type="number" placeholder="Enter amount" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} min="10" />
              <p className="text-xs text-muted-foreground">
                Available: <strong>${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong> — Min: $10.00
              </p>
            </div>

            <Button onClick={handleWithdrawClick} className="w-full" size="lg">
              <ArrowUpFromLine className="h-4 w-4 mr-2" /> Submit Withdrawal Request
            </Button>
          </CardContent>
        </Card>

        {/* Transaction Password Dialog */}
        <Dialog open={txPasswordPrompt} onOpenChange={setTxPasswordPrompt}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Enter Transaction Password</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Please enter your transaction/withdrawal password to confirm this withdrawal.</p>
              <Input
                type="password"
                placeholder="Transaction password"
                value={txPasswordInput}
                onChange={e => setTxPasswordInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleWithdrawConfirm()}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setTxPasswordPrompt(false)}>Cancel</Button>
              <Button size="sm" onClick={handleWithdrawConfirm}>Confirm Withdrawal</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ──── MAIN VIEW ────
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-black">Wallet</h1>
          <p className="text-muted-foreground text-xs mt-0.5">Manage your crypto deposits and withdrawals</p>
        </div>
        <Button
          variant="outline"
          className="h-12 px-5 text-sm font-bold border-2 rounded-lg text-primary"
          onClick={() => navigate('/dashboard/wallet/history')}
        >
          Transaction History
        </Button>
      </div>

      {/* Balance */}
      <div className="rounded-xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/15 p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center border-2 border-primary/20">
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Available Balance</p>
            <p className="text-2xl font-black font-display">${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
          </div>
        </div>
      </div>

      {/* Saved Wallets */}
      <div className="rounded-xl border-2 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-sm font-black">Saved Wallets</h2>
          <Dialog open={addWalletOpen} onOpenChange={setAddWalletOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="gap-1 text-xs h-8 border-2 rounded-lg font-bold">
                <Plus className="h-3.5 w-3.5" /> Add Wallet
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display">Add New Wallet</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Wallet Label</Label>
                  <Input placeholder="e.g. My BTC Wallet" value={newWalletLabel} onChange={e => setNewWalletLabel(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Cryptocurrency</Label>
                  <Select value={newWalletCrypto} onValueChange={setNewWalletCrypto}>
                    <SelectTrigger><SelectValue placeholder="Select crypto" /></SelectTrigger>
                    <SelectContent>
                      {cryptoOptions.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          <span className="flex items-center gap-2"><span>{c.icon}</span> {c.name}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Wallet Address</Label>
                  <Input placeholder="Enter wallet address" value={newWalletAddress} onChange={e => setNewWalletAddress(e.target.value)} className="font-mono text-xs" />
                </div>
                <Button onClick={handleAddWallet} className="w-full">Save Wallet</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        {savedWallets.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No saved wallets yet.</p>
        ) : (
          <div className="space-y-2">
            {savedWallets.map(w => {
              const crypto = cryptoOptions.find(c => c.id === w.crypto);
              return (
                <div key={w.id} className="flex items-center justify-between p-2.5 rounded-lg border-2 bg-muted/20">
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{crypto?.icon ?? '?'}</span>
                    <div>
                      <p className="text-xs font-bold">{w.label}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{w.address}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteWallet(w.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
