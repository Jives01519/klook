import type { User, MembershipLevel } from '@/types/membership';
import { supabase } from '@/integrations/supabase/client';
import { fetchPlatformSetting, savePlatformSetting, subscribePlatformSetting } from '@/lib/platformStateStore';

export const SUPER_ADMIN_EMAIL = (import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'klook@admin.com').trim().toLowerCase();

export type LoginPortal = 'admin' | 'user';

export function isSuperAdminEmail(email?: string | null): boolean {
  return email?.toLowerCase() === SUPER_ADMIN_EMAIL;
}

export function isAdminRole(role?: string | null): boolean {
  const normalizedRole = role?.toLowerCase();
  return normalizedRole === 'admin' || normalizedRole === 'super_admin';
}

export function resolveUserRole(email?: string | null, role?: string | null): User['role'] {
  if (isSuperAdminEmail(email) && role?.toLowerCase() === 'super_admin') return 'super_admin';
  return isAdminRole(role) ? 'admin' : 'user';
}

export function hasSuperAdminAccess(email?: string | null, _role?: string | null): boolean {
  return isSuperAdminEmail(email) && _role?.toLowerCase() === 'super_admin';
}

export function hasAdminAccess(email?: string | null, role?: string | null): boolean {
  return isAdminRole(role);
}

export function canAccessLoginPortal(
  email: string | null | undefined,
  role: string | null | undefined,
  portal: LoginPortal,
): boolean {
  const isAdmin = hasAdminAccess(email, role);
  return portal === 'admin' ? isAdmin : !isAdmin;
}

// Super admin account — cannot be deleted
const DEFAULT_SUPER_ADMIN: User & { invitationCode: string } = {
  id: 'superadmin-001',
  name: 'Super Admin',
  username: 'Superadmin',
  email: SUPER_ADMIN_EMAIL,
  role: 'super_admin',
  membership: 'diamond',
  joinedAt: '2024-01-01',
  invitationCode: 'SHADMIN01',
};

const DEFAULT_SUPER_ADMIN_PASSWORD = 'Worth$30M';

const STORAGE_KEY = 'dm_registered_users';
const SUPER_ADMIN_STORAGE_KEY = 'dm_super_admin';
const SUPER_ADMIN_PASSWORD_KEY = 'dm_super_admin_password';
const BONUS_SETTINGS_KEY = 'dm_registration_bonus';

export interface SuperAdminData {
  name: string;
  username: string;
  email: string;
  invitationCode: string;
}

export interface RegistrationBonusSettings {
  enabled: boolean;
  amount: number;
}

// Get super admin data (with overrides from localStorage)
export function getSuperAdmin(): User & { invitationCode: string } {
  try {
    const saved = localStorage.getItem(SUPER_ADMIN_STORAGE_KEY);
    if (saved) {
      const overrides = JSON.parse(saved);
      return { ...DEFAULT_SUPER_ADMIN, ...overrides, email: SUPER_ADMIN_EMAIL, role: 'super_admin' };
    }
  } catch {}
  return { ...DEFAULT_SUPER_ADMIN };
}

// For backward compat
export const SUPER_ADMIN = getSuperAdmin();

export function getSuperAdminPassword(): string {
  return localStorage.getItem(SUPER_ADMIN_PASSWORD_KEY) || DEFAULT_SUPER_ADMIN_PASSWORD;
}

export function updateSuperAdmin(updates: Partial<SuperAdminData & { password?: string }>): void {
  const { password, ...profileUpdates } = updates;
  if (Object.keys(profileUpdates).length > 0) {
    const current = getSuperAdmin();
    const updated = { ...current, ...profileUpdates };
    localStorage.setItem(SUPER_ADMIN_STORAGE_KEY, JSON.stringify({
      name: updated.name,
      username: updated.username,
      email: SUPER_ADMIN_EMAIL,
      invitationCode: updated.invitationCode,
    }));
  }
  if (password) {
    localStorage.setItem(SUPER_ADMIN_PASSWORD_KEY, password);
  }
}

// Registration bonus settings
export function getRegistrationBonus(): RegistrationBonusSettings {
  try {
    const saved = localStorage.getItem(BONUS_SETTINGS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return { enabled: true, amount: 10 };
}

export function saveRegistrationBonus(settings: RegistrationBonusSettings): void {
  localStorage.setItem(BONUS_SETTINGS_KEY, JSON.stringify(settings));
}

export async function fetchRegistrationBonusFromCloud(): Promise<RegistrationBonusSettings> {
  const settings = await fetchPlatformSetting<RegistrationBonusSettings>('registration_bonus', getRegistrationBonus());
  saveRegistrationBonus(settings);
  return settings;
}

export async function saveRegistrationBonusToCloud(settings: RegistrationBonusSettings): Promise<void> {
  await savePlatformSetting('registration_bonus', settings);
  saveRegistrationBonus(settings);
}

export function subscribeRegistrationBonus(cb: (settings: RegistrationBonusSettings) => void): () => void {
  return subscribePlatformSetting<RegistrationBonusSettings>('registration_bonus', value => {
    if (!value) return;
    saveRegistrationBonus(value);
    cb(value);
  });
}

export interface RegisteredUser extends User {
  password: string;
  transactionPassword: string;
  phone?: string;
  balance: number;
  creditScore: number;
  referredBy?: string;
  invitationCode: string;
  location?: string;
  status: 'active' | 'suspended';
}

function generateInvitationCode(): string {
  return 'SH' + Math.random().toString(36).slice(2, 8).toUpperCase();
}

// Get all registered users from localStorage
export function getRegisteredUsers(): RegisteredUser[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

// Save registered users to localStorage
export function saveRegisteredUsers(users: RegisteredUser[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

// Register a new user
export function registerUser(data: {
  name: string;
  username: string;
  email: string;
  password: string;
  transactionPassword: string;
  referralCode?: string;
}): RegisteredUser {
  const users = getRegisteredUsers();
  const bonus = getRegistrationBonus();
  const newUser: RegisteredUser = {
    id: Date.now().toString(),
    name: data.name,
    username: data.username,
    email: data.email,
    role: 'user',
    membership: 'normal',
    joinedAt: new Date().toISOString().split('T')[0],
    password: data.password,
    transactionPassword: data.transactionPassword,
    phone: '',
    balance: bonus.enabled ? bonus.amount : 0,
    creditScore: 0,
    referredBy: data.referralCode || '',
    invitationCode: generateInvitationCode(),
    location: '',
    status: 'active',
  };
  users.push(newUser);
  saveRegisteredUsers(users);
  return newUser;
}

// Authenticate a user (checks super admin first, then registered users)
export function authenticateUser(identifier: string, password: string): { success: boolean; user?: User; error?: string } {
  // Check super admin
  const superAdmin = getSuperAdmin();
  const superAdminPassword = getSuperAdminPassword();
  if ((identifier.toLowerCase() === SUPER_ADMIN_EMAIL || identifier === superAdmin.username) && password === superAdminPassword) {
    return { success: true, user: superAdmin };
  }

  // Check registered users
  const users = getRegisteredUsers();
  const found = users.find(u => u.email === identifier || u.username === identifier);
  if (found) {
    if (found.password !== password) return { success: false, error: 'Invalid credentials' };
    if (found.status === 'suspended') return { success: false, error: 'Your account has been suspended. Please contact support.' };
    return { success: true, user: found };
  }

  // Check training accounts
  const trainingAccounts = getTrainingAccounts();
  const trainFound = trainingAccounts.find(u => u.email === identifier || u.username === identifier);
  if (trainFound) {
    if (trainFound.password !== password) return { success: false, error: 'Invalid credentials' };
    if (trainFound.status === 'suspended') return { success: false, error: 'Your account has been suspended. Please contact support.' };
    return { success: true, user: trainFound };
  }

  return { success: false, error: 'Invalid credentials' };
}

// Update a registered user
export function updateRegisteredUser(userId: string, updates: Partial<RegisteredUser>): RegisteredUser | null {
  const users = getRegisteredUsers();
  const idx = users.findIndex(u => u.id === userId);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], ...updates };
  saveRegisteredUsers(users);
  return users[idx];
}

// Delete a registered user (super admin cannot be deleted)
export function deleteRegisteredUser(userId: string): boolean {
  if (isSuperAdmin(userId)) return false;
  const users = getRegisteredUsers();
  const filtered = users.filter(u => u.id !== userId);
  if (filtered.length === users.length) return false;
  saveRegisteredUsers(filtered);
  return true;
}

// Check if a user ID is the super admin
export function isSuperAdmin(userId: string): boolean {
  return userId === getSuperAdmin().id;
}

// Get all users for admin views (registered users only, no super admin in user list)
export function getAllUsers(): RegisteredUser[] {
  return getRegisteredUsers();
}

// ─── Deposit Wallet Addresses ───
const WALLET_ADDRESSES_KEY = 'dm_wallet_addresses';

export interface DepositWalletAddresses {
  btc: string;
  eth: string;
  usdt_trc: string;
  usdt_erc: string;
  bnb: string;
}

const defaultWalletAddresses: DepositWalletAddresses = {
  btc: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
  eth: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  usdt_trc: 'TN2YqU6VPnMBKbp6GbZKpNcAqJx7ZwGh9A',
  usdt_erc: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  bnb: 'bnb1grpf0955h0ykzq3ar5nmum7y6gdfl6lxfn46h2',
};

export function getWalletAddresses(): DepositWalletAddresses {
  try {
    const data = localStorage.getItem(WALLET_ADDRESSES_KEY);
    return data ? JSON.parse(data) : defaultWalletAddresses;
  } catch { return defaultWalletAddresses; }
}

export function saveWalletAddresses(addresses: DepositWalletAddresses) {
  localStorage.setItem(WALLET_ADDRESSES_KEY, JSON.stringify(addresses));
}

// ─── Cloud-synced wallet addresses (admin-controlled, visible to all users) ───
export async function fetchWalletAddressesFromCloud(): Promise<DepositWalletAddresses> {
  const { data, error } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'wallet_addresses')
    .maybeSingle();
  if (error) throw error;
  if (!data?.value) return getWalletAddresses();
  const merged = { ...defaultWalletAddresses, ...(data.value as Partial<DepositWalletAddresses>) };
  saveWalletAddresses(merged);
  return merged;
}

export async function saveWalletAddressesToCloud(addresses: DepositWalletAddresses): Promise<boolean> {
  const { error } = await supabase
    .from('platform_settings')
    .upsert({ key: 'wallet_addresses', value: addresses as any, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) {
    console.error('saveWalletAddressesToCloud error', error);
    return false;
  }
  saveWalletAddresses(addresses);
  return true;
}

// ─── WhatsApp Number ───
const WHATSAPP_KEY = 'dm_whatsapp_number';

export function getWhatsAppNumber(): string {
  return localStorage.getItem(WHATSAPP_KEY) || '';
}

export function saveWhatsAppNumber(number: string) {
  localStorage.setItem(WHATSAPP_KEY, number);
}

export async function fetchWhatsAppNumberFromCloud(): Promise<string> {
  const value = await fetchPlatformSetting<{ number: string }>('whatsapp_number', { number: getWhatsAppNumber() });
  saveWhatsAppNumber(value.number || '');
  return value.number || '';
}

export async function saveWhatsAppNumberToCloud(number: string): Promise<void> {
  await savePlatformSetting('whatsapp_number', { number });
  saveWhatsAppNumber(number);
}

export function subscribeWhatsAppNumber(cb: (number: string) => void): () => void {
  return subscribePlatformSetting<{ number: string }>('whatsapp_number', value => {
    const number = value?.number || '';
    saveWhatsAppNumber(number);
    cb(number);
  });
}

// ─── Telegram Support Link ───
const TELEGRAM_SUPPORT_KEY = 'dm_telegram_support_url';

export function getTelegramSupportUrl(): string {
  return localStorage.getItem(TELEGRAM_SUPPORT_KEY) || '';
}

export function saveTelegramSupportUrl(url: string) {
  localStorage.setItem(TELEGRAM_SUPPORT_KEY, url);
}

export async function fetchTelegramSupportUrlFromCloud(): Promise<string> {
  const value = await fetchPlatformSetting<{ url: string }>('telegram_support_url', { url: getTelegramSupportUrl() });
  saveTelegramSupportUrl(value.url || '');
  return value.url || '';
}

export async function saveTelegramSupportUrlToCloud(url: string): Promise<void> {
  await savePlatformSetting('telegram_support_url', { url });
  saveTelegramSupportUrl(url);
}

export function subscribeTelegramSupportUrl(cb: (url: string) => void): () => void {
  return subscribePlatformSetting<{ url: string }>('telegram_support_url', value => {
    const url = value?.url || '';
    saveTelegramSupportUrl(url);
    cb(url);
  });
}

// ─── Training Accounts ───
const TRAINING_KEY = 'dm_training_accounts';

export interface TrainingAccount {
  id: string;
  name: string;
  username: string;
  email: string;
  password: string;
  transactionPassword: string;
  role: 'user';
  membership: MembershipLevel;
  joinedAt: string;
  balance: number;
  isTraining: true;
  status: 'active' | 'suspended';
  invitationCode: string;
  referredBy?: string;
}

// Resolve a referral code to the account name (checks super admin, registered users, and training accounts)
export function resolveReferrer(code: string): string | null {
  if (!code) return null;
  const superAdmin = getSuperAdmin();
  if (superAdmin.invitationCode === code) return superAdmin.name;
  const users = getRegisteredUsers();
  const foundUser = users.find(u => u.invitationCode === code);
  if (foundUser) return foundUser.name;
  const training = getTrainingAccounts();
  const foundTraining = training.find(t => t.invitationCode === code);
  if (foundTraining) return foundTraining.name;
  return null;
}

// Credit referrer 20% of product profit
export function creditReferrer(referralCode: string, profitAmount: number): void {
  if (!referralCode || profitAmount <= 0) return;
  const commission = profitAmount * 0.2;
  // Check registered users
  const users = getRegisteredUsers();
  const userIdx = users.findIndex(u => u.invitationCode === referralCode);
  if (userIdx !== -1) {
    users[userIdx].balance += commission;
    saveRegisteredUsers(users);
    return;
  }
  // Check training accounts
  const accounts = getTrainingAccounts();
  const trainIdx = accounts.findIndex(t => t.invitationCode === referralCode);
  if (trainIdx !== -1) {
    accounts[trainIdx].balance += commission;
    saveTrainingAccounts(accounts);
  }
}

export function getTrainingAccounts(): TrainingAccount[] {
  try {
    const data = localStorage.getItem(TRAINING_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

export function saveTrainingAccounts(accounts: TrainingAccount[]) {
  localStorage.setItem(TRAINING_KEY, JSON.stringify(accounts));
}
