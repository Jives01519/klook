import { describe, expect, it } from 'vitest';
import { pairRealAndVirtualAccounts } from '@/lib/adminAccountPairing';

describe('pairRealAndVirtualAccounts', () => {
  it('matches trimmed referral codes case-insensitively and places unmatched accounts in placeholder rows', () => {
    const firstReal = {
      id: 'real-profile-1',
      invitation_code: ' REF-1 ',
      referred_by: '',
    };
    const secondReal = {
      id: 'real-profile-2',
      invitation_code: 'REF-2',
      referred_by: '',
    };
    const virtuals = [
      { id: 'virtual-first', invitation_code: '', referred_by: '  rEf-1 ' },
      { id: 'virtual-additional', invitation_code: '', referred_by: 'REF-1' },
      { id: 'virtual-not-a-code-match', invitation_code: '', referred_by: 'real-profile-1' },
      { id: 'virtual-unreferenced', invitation_code: '', referred_by: '' },
    ];

    expect(pairRealAndVirtualAccounts([firstReal, secondReal], virtuals)).toEqual([
      { real: firstReal, virtual: virtuals[0] },
      { real: null, virtual: virtuals[1] },
      { real: secondReal, virtual: null },
      { real: null, virtual: virtuals[2] },
      { real: null, virtual: virtuals[3] },
    ]);
  });
});
