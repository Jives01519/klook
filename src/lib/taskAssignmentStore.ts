import { supabase } from '@/integrations/supabase/client';
import type { MembershipLevel } from '@/types/membership';

export interface TaskAssignmentRecord {
  id: string;
  userId: string;
  userName: string;
  membership: MembershipLevel;
  maxSubmissions: number;
  premiumTasks: number;
  group: string;
  isManual: boolean;
  premiumProduct?: {
    name: string;
    name2?: string;
    image?: string;
    image2?: string;
    price1?: number;
    price2?: number;
    position: number;
    amount: number;
    commission: number;
  } | null;
}

function mapRow(row: any): TaskAssignmentRecord {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    membership: row.membership as MembershipLevel,
    maxSubmissions: row.max_submissions,
    premiumTasks: row.premium_tasks,
    group: row.assigned_group,
    isManual: row.is_manual ?? false,
    premiumProduct: row.premium_product || null,
  };
}

// Cache to prevent data disappearing on transient errors
let _assignmentsCache: TaskAssignmentRecord[] = [];

const TASK_ASSIGNMENT_COLUMNS = 'id,user_id,user_name,membership,max_submissions,premium_tasks,assigned_group,is_manual,premium_product';

export async function fetchAllTaskAssignments(): Promise<TaskAssignmentRecord[]> {
  const { data, error } = await supabase
    .from('task_assignments')
    .select(TASK_ASSIGNMENT_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching task assignments:', error);
    return _assignmentsCache;
  }
  const result = (data || []).map(mapRow);
  _assignmentsCache = result;
  return result;
}

export async function fetchUserTaskAssignment(userId: string): Promise<TaskAssignmentRecord | null> {
  const { data, error } = await supabase
    .from('task_assignments')
    .select(TASK_ASSIGNMENT_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) { console.error('Error fetching user task assignment:', error); return null; }
  return data ? mapRow(data) : null;
}

export async function upsertTaskAssignment(assignment: Omit<TaskAssignmentRecord, 'id'>): Promise<TaskAssignmentRecord | null> {
  const { data, error } = await supabase
    .from('task_assignments')
    .upsert({
      user_id: assignment.userId,
      user_name: assignment.userName,
      membership: assignment.membership,
      max_submissions: assignment.maxSubmissions,
      premium_tasks: assignment.premiumTasks,
      assigned_group: assignment.group,
      is_manual: assignment.isManual ?? false,
      premium_product: assignment.premiumProduct || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
    .select(TASK_ASSIGNMENT_COLUMNS)
    .single();
  if (error) { console.error('Error upserting task assignment:', error); return null; }
  return data ? mapRow(data) : null;
}

export async function upsertMultipleAssignments(assignments: Omit<TaskAssignmentRecord, 'id'>[]): Promise<boolean> {
  const rows = assignments.map(a => ({
    user_id: a.userId,
    user_name: a.userName,
    membership: a.membership,
    max_submissions: a.maxSubmissions,
    premium_tasks: a.premiumTasks,
    assigned_group: a.group,
    is_manual: a.isManual ?? false,
    premium_product: a.premiumProduct || null,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await supabase
    .from('task_assignments')
    .upsert(rows, { onConflict: 'user_id' });
  if (error) { console.error('Error upserting assignments:', error); return false; }
  return true;
}

export async function deleteTaskAssignment(userId: string): Promise<boolean> {
  const { error } = await supabase
    .from('task_assignments')
    .delete()
    .eq('user_id', userId);
  if (error) { console.error('Error deleting task assignment:', error); return false; }
  return true;
}

export async function updateTaskAssignment(userId: string, updates: Partial<{
  premiumTasks: number;
  premiumProduct: any;
  group: string;
}>): Promise<boolean> {
  const dbUpdates: Record<string, any> = { updated_at: new Date().toISOString() };
  if (updates.premiumTasks !== undefined) dbUpdates.premium_tasks = updates.premiumTasks;
  if (updates.premiumProduct !== undefined) dbUpdates.premium_product = updates.premiumProduct;
  if (updates.group !== undefined) dbUpdates.assigned_group = updates.group;
  
  const { error } = await supabase
    .from('task_assignments')
    .update(dbUpdates as any)
    .eq('user_id', userId);
  if (error) { console.error('Error updating task assignment:', error); return false; }
  return true;
}
