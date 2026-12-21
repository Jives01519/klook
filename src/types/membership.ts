export type MembershipLevel = 'trial' | 'normal' | 'silver' | 'gold' | 'platinum' | 'diamond';

export const MEMBERSHIP_LIMITS: Record<MembershipLevel, number> = {
  trial: 25,
  normal: 45,
  silver: 50,
  gold: 55,
  platinum: 60,
  diamond: 65,
};

export const MEMBERSHIP_LABELS: Record<MembershipLevel, string> = {
  trial: 'Trial',
  normal: 'Normal',
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
  diamond: 'Diamond',
};

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'user' | 'admin' | 'super_admin';
  membership: MembershipLevel;
  avatar?: string;
  joinedAt: string;
  referralCode?: string;
  transactionPassword?: string;
}

export interface ProductSubmission {
  id: string;
  userId: string;
  title: string;
  description: string;
  url: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  assignedBy?: string;
}

export interface TaskAssignment {
  id: string;
  userId: string;
  userName: string;
  membership: MembershipLevel;
  assignedProducts: number;
  maxProducts: number;
}
