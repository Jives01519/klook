export interface AccountReferralFields {
  id: string;
  user_id: string;
  invitation_code: string;
  referred_by: string;
}

export interface AccountPair<T> {
  real: T | null;
  virtual: T | null;
}

export function pairRealAndVirtualAccounts<T extends AccountReferralFields>(
  realAccounts: readonly T[],
  virtualAccounts: readonly T[],
): AccountPair<T>[] {
  const pairedRows: AccountPair<T>[] = [];
  const matchedVirtualIds = new Set<string>();

  for (const real of realAccounts) {
    const referredVirtuals = virtualAccounts.filter(v =>
      !matchedVirtualIds.has(v.id) &&
      !!v.referred_by &&
      (v.referred_by === real.invitation_code ||
        v.referred_by === real.id ||
        v.referred_by === real.user_id)
    );

    if (referredVirtuals.length === 0) {
      pairedRows.push({ real, virtual: null });
      continue;
    }

    referredVirtuals.forEach((virtual, index) => {
      matchedVirtualIds.add(virtual.id);
      pairedRows.push({ real: index === 0 ? real : null, virtual });
    });
  }

  for (const virtual of virtualAccounts) {
    if (!matchedVirtualIds.has(virtual.id)) {
      pairedRows.push({ real: null, virtual });
    }
  }

  return pairedRows;
}
