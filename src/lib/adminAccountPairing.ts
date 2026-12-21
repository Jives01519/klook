export interface AccountReferralFields {
  id: string;
  invitation_code: string | null;
  referred_by: string | null;
}

export interface AccountPair<T> {
  real: T | null;
  virtual: T | null;
}

export function normalizeReferralCode(code: string | null | undefined): string {
  return code?.trim().toLowerCase() ?? '';
}

export function pairRealAndVirtualAccounts<T extends AccountReferralFields>(
  realAccounts: readonly T[],
  virtualAccounts: readonly T[],
): AccountPair<T>[] {
  const pairedRows: AccountPair<T>[] = [];
  const matchedVirtualIds = new Set<string>();

  for (const real of realAccounts) {
    const invitationCode = normalizeReferralCode(real.invitation_code);
    const referredVirtuals = virtualAccounts.filter(v =>
      !matchedVirtualIds.has(v.id) &&
      !!invitationCode &&
      normalizeReferralCode(v.referred_by) === invitationCode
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
