import { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { fetchPlatformSetting, savePlatformSetting, subscribePlatformSetting } from '@/lib/platformStateStore';
import { useAuth } from '@/context/AuthContext';
import { hasAdminAccess } from '@/lib/userStore';
import { DEFAULT_EMPLOYEE_LEVELS, type EmployeeLevel } from '@/context/activityDefaults';

export interface SalaryMilestone {
  day: number;
  reward: string;
}

export interface MembershipRow {
  level: string;
  deposit: string;
  dailyTasks: number;
  commission: string;
}

export interface ActivityData {
  salaryMilestones: SalaryMilestone[];
  salaryTerms: string;
  membershipData: MembershipRow[];
  employeeLevels: EmployeeLevel[];
}

const defaultData: ActivityData = {
  salaryMilestones: [
    { day: 5, reward: '$800' },
    { day: 15, reward: '$1,500' },
    { day: 30, reward: '$3,800' },
  ],
  salaryTerms: 'Hospitality rewards are credited after completing the required hotel stay review activities and reaching days 5, 15, and 30.',
  membershipData: [
    { level: 'Normal', deposit: '$99', dailyTasks: 45, commission: '0.50%' },
    { level: 'Silver', deposit: '$399', dailyTasks: 50, commission: '0.75%' },
    { level: 'Gold', deposit: '$999', dailyTasks: 55, commission: '1.00%' },
    { level: 'Platinum', deposit: '$3,999', dailyTasks: 60, commission: '1.25%' },
    { level: 'Diamond', deposit: '$7,999', dailyTasks: 65, commission: '1.50%' },
  ],
  employeeLevels: DEFAULT_EMPLOYEE_LEVELS,
};

const STORAGE_KEY = 'activity-data-v7';
const ACTIVITY_SCHEMA_VERSION = 3;

function normalizeActivityData(value: unknown): ActivityData {
  const parsed = (typeof value === 'object' && value !== null ? value : {}) as Partial<ActivityData> & {
    checkInProgram?: unknown;
    checkInTerms?: unknown;
    schemaVersion?: number;
  };
  const hasCurrentSchema = parsed.schemaVersion === ACTIVITY_SCHEMA_VERSION;

  return {
    salaryMilestones: Array.isArray(parsed.salaryMilestones) && parsed.salaryMilestones.length
      ? parsed.salaryMilestones
      : Array.isArray(parsed.checkInProgram) && parsed.checkInProgram.length
        ? parsed.checkInProgram
        : defaultData.salaryMilestones,
    salaryTerms: typeof parsed.salaryTerms === 'string' && parsed.salaryTerms.trim()
      ? parsed.salaryTerms
      : typeof parsed.checkInTerms === 'string' && parsed.checkInTerms.trim()
        ? parsed.checkInTerms
        : defaultData.salaryTerms,
    membershipData: hasCurrentSchema && Array.isArray(parsed.membershipData) && parsed.membershipData.length ? parsed.membershipData : defaultData.membershipData,
    employeeLevels: hasCurrentSchema && Array.isArray(parsed.employeeLevels) && parsed.employeeLevels.length ? parsed.employeeLevels : defaultData.employeeLevels,
  };
}

interface ActivityContextType {
  data: ActivityData;
  updateData: (newData: ActivityData) => Promise<boolean>;
}

const ActivityContext = createContext<ActivityContextType | undefined>(undefined);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [data, setData] = useState<ActivityData>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? normalizeActivityData(JSON.parse(stored)) : defaultData;
    } catch {
      return defaultData;
    }
  });
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    let active = true;
    const applyValue = (value: unknown) => {
      const next = normalizeActivityData(value);
      if (!active) return;
      setData(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...next, schemaVersion: ACTIVITY_SCHEMA_VERSION }));
      } catch (error) {
        console.error('Unable to cache activity settings:', error);
      }
      window.dispatchEvent(new CustomEvent('activity-data-updated'));
    };

    const cachedData = { ...dataRef.current, schemaVersion: ACTIVITY_SCHEMA_VERSION };
    fetchPlatformSetting<unknown | null>('activity_data', null)
      .then(value => {
        if (value) {
          applyValue(value);
          return;
        }
        applyValue(cachedData);
        if (hasAdminAccess(user?.email, user?.role)) {
          savePlatformSetting('activity_data', cachedData)
            .catch(error => console.error('Unable to migrate cached activity settings:', error));
        }
      })
      .catch(error => console.error('Unable to load activity settings:', error));
    const unsubscribe = subscribePlatformSetting<unknown>('activity_data', value => {
      if (value) applyValue(value);
    });

    const handler = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) setData(normalizeActivityData(JSON.parse(stored)));
      } catch (error) {
        console.error('Unable to read cached activity settings:', error);
      }
    };
    window.addEventListener('storage', handler);
    window.addEventListener('activity-data-updated', handler);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('storage', handler);
      window.removeEventListener('activity-data-updated', handler);
    };
  }, [user?.id, user?.email, user?.role]);

  const updateData = async (newData: ActivityData): Promise<boolean> => {
    const next = normalizeActivityData({ ...newData, schemaVersion: ACTIVITY_SCHEMA_VERSION });
    try {
      await savePlatformSetting('activity_data', { ...next, schemaVersion: ACTIVITY_SCHEMA_VERSION });
      setData(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...next, schemaVersion: ACTIVITY_SCHEMA_VERSION }));
      } catch (error) {
        console.error('Unable to cache saved activity settings:', error);
      }
      window.dispatchEvent(new CustomEvent('activity-data-updated'));
      return true;
    } catch (error) {
      console.error('Unable to save activity settings:', error);
      return false;
    }
  };

  return (
    <ActivityContext.Provider value={{ data, updateData }}>
      {children}
    </ActivityContext.Provider>
  );
}

export function useActivity() {
  const ctx = useContext(ActivityContext);
  if (!ctx) throw new Error('useActivity must be used within ActivityProvider');
  return ctx;
}
