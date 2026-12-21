import { describe, expect, it } from 'vitest';
import { pairRealAndVirtualAccounts } from '@/lib/adminAccountPairing';

describe('pairRealAndVirtualAccounts', () => {
  it('aligns referrals by code or ID, leaves placeholder rows, and appends unreferenced virtual accounts', () => {
    const firstReal = {
      id: 'real-profile-1',
      user_id: 'real-user-1',
      invitation_code: 'REF-1',
      referred_by: '',
    };
    const secondReal = {
      id: 'real-profile-2',
      user_id: 'real-user-2',
      invitation_code: 'REF-2',
      referred_by: '',
    };
    const virtuals = [
      { id: 'virtual-code', user_id: 'v-code', invitation_code: '', referred_by: 'REF-1' },
      { id: 'virtual-profile-id', user_id: 'v-profile', invitation_code: '', referred_by: 'real-profile-1' },
      { id: 'virtual-user-id', user_id: 'v-user', invitation_code: '', referred_by: 'real-user-1' },
      { id: 'virtual-unreferenced', user_id: 'v-orphan', invitation_code: '', referred_by: '' },
    ];

    expect(pairRealAndVirtualAccounts([firstReal, secondReal], virtuals)).toEqual([
      { real: firstReal, virtual: virtuals[0] },
      { real: null, virtual: virtuals[1] },
      { real: null, virtual: virtuals[2] },
      { real: secondReal, virtual: null },
      { real: null, virtual: virtuals[3] },
    ]);
  });
});
