import { addTransaction } from '@/lib/transactionStore';

const REWARD_LABELS: Record<string, { title: string; source: string }> = {
  checkin: { title: 'Daily Check-in Reward', source: 'Daily Check-in' },
  spin: { title: 'Spin & Win Bonus', source: 'Spin & Win' },
  magic_box: { title: 'Magic Box Bonus', source: 'Magic Box' },
};

export async function recordRewardReceipt(
  userId: string,
  userName: string,
  eventType: 'checkin' | 'spin' | 'magic_box',
  amount: number,
) {
  if (amount <= 0) return;
  const meta = REWARD_LABELS[eventType];
  const now = new Date();
  const randHex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  try {
    await addTransaction({
      userId,
      userName,
      type: 'deposit',
      crypto: meta.source,
      amount,
      status: 'approved',
      tracking: randHex(10).toUpperCase(),
      date: now.toISOString(),
      txHash: '0x' + randHex(4) + '...' + randHex(4),
    });
  } catch (e) { console.error('reward receipt insert failed', e); }
  try {
    const key = `dm_user_notifications_${userId}`;
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    existing.unshift({
      id: `rwd-${eventType}-${Date.now()}`,
      type: 'notification',
      title: meta.title,
      message: `You received $${amount.toFixed(2)} from ${meta.source}. It has been credited to your wallet.`,
      date: now.toISOString().split('T')[0],
      active: true,
    });
    localStorage.setItem(key, JSON.stringify(existing.slice(0, 100)));
  } catch (e) { console.error('reward notification save failed', e); }
}