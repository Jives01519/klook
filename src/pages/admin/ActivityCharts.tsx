import { useState } from 'react';
import { TrendingUp, Users, Pencil, Save, X, Plus, Trash2, CalendarCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useActivity } from '@/context/ActivityContext';
import type { MembershipRow, SalaryMilestone } from '@/context/ActivityContext';
import type { EmployeeLevel } from '@/context/activityDefaults';
import { toast } from 'sonner';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const badgeColors: Record<string, string> = {
  Normal: 'bg-membership-normal',
  Silver: 'bg-membership-silver',
  Gold: 'bg-membership-gold',
  Platinum: 'bg-membership-platinum',
  Diamond: 'bg-membership-diamond',
};

export default function ActivityCharts() {
  const { data, updateData } = useActivity();
  const [editSection, setEditSection] = useState<string | null>(null);
  const [salaryDraft, setSalaryDraft] = useState<SalaryMilestone[]>([]);
  const [salaryTermsDraft, setSalaryTermsDraft] = useState('');
  const [membershipDraft, setMembershipDraft] = useState<MembershipRow[]>([]);
  const [employeeDraft, setEmployeeDraft] = useState<EmployeeLevel[]>([]);

  const startEdit = (section: string) => {
    if (section === 'salary') {
      setSalaryDraft(JSON.parse(JSON.stringify(data.salaryMilestones)));
      setSalaryTermsDraft(data.salaryTerms);
    }
    if (section === 'membership') setMembershipDraft(JSON.parse(JSON.stringify(data.membershipData)));
    if (section === 'employee') setEmployeeDraft(JSON.parse(JSON.stringify(data.employeeLevels)));
    setEditSection(section);
  };

  const cancelEdit = () => setEditSection(null);

  const saveEdit = async (section: string) => {
    let updated = data;
    if (section === 'salary') updated = { ...data, salaryMilestones: salaryDraft, salaryTerms: salaryTermsDraft };
    if (section === 'membership') updated = { ...data, membershipData: membershipDraft };
    if (section === 'employee') updated = { ...data, employeeLevels: employeeDraft };
    const saved = await updateData(updated);
    if (!saved) {
      toast.error('Activity settings could not be saved to the server.');
      return;
    }
    setEditSection(null);
    toast.success('Activity data updated successfully! Changes are live for all users.');
  };

  const updateSalaryField = (idx: number, field: keyof SalaryMilestone, value: string | number) => {
    const next = [...salaryDraft];
    next[idx] = { ...next[idx], [field]: field === 'day' ? Number(value) : value };
    setSalaryDraft(next);
  };

  const addSalaryMilestone = () => {
    setSalaryDraft([...salaryDraft, { day: 0, reward: '$0' }]);
  };

  const removeSalaryMilestone = (idx: number) => {
    setSalaryDraft(salaryDraft.filter((_, i) => i !== idx));
  };

  const updateMembershipField = (idx: number, field: keyof MembershipRow, value: string | number) => {
    const next = [...membershipDraft];
    next[idx] = { ...next[idx], [field]: field === 'dailyTasks' ? Number(value) : value } as MembershipRow;
    setMembershipDraft(next);
  };

  const updateEmployeePerk = (lvlIdx: number, perkIdx: number, value: string) => {
    const next = [...employeeDraft];
    next[lvlIdx] = { ...next[lvlIdx], perks: [...next[lvlIdx].perks] };
    next[lvlIdx].perks[perkIdx] = value;
    setEmployeeDraft(next);
  };

  const addPerk = (lvlIdx: number) => {
    const next = [...employeeDraft];
    next[lvlIdx] = { ...next[lvlIdx], perks: [...next[lvlIdx].perks, 'New perk'] };
    setEmployeeDraft(next);
  };

  const removePerk = (lvlIdx: number, perkIdx: number) => {
    const next = [...employeeDraft];
    next[lvlIdx] = { ...next[lvlIdx], perks: next[lvlIdx].perks.filter((_, i) => i !== perkIdx) };
    setEmployeeDraft(next);
  };

  return (
    <div className="space-y-3">

      <Accordion type="single" collapsible className="space-y-3">
        {/* Salary milestones */}
        <AccordionItem value="salary" className="rounded-xl border bg-card px-5 shadow-sm">
          <AccordionTrigger className="py-5 hover:no-underline">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <CalendarCheck className="h-5 w-5 text-primary" />
              </div>
              <div className="text-left">
                <p className="font-display font-bold text-sm uppercase tracking-wide">Hospitality Rewards</p>
                <p className="text-xs text-muted-foreground font-normal">Manage hospitality reward milestones and amounts</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="flex justify-end mb-3">
              {editSection === 'salary' ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={cancelEdit}><X className="h-4 w-4 mr-1" />Cancel</Button>
                  <Button size="sm" onClick={() => saveEdit('salary')}><Save className="h-4 w-4 mr-1" />Save</Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => startEdit('salary')}><Pencil className="h-4 w-4 mr-1" />Edit</Button>
              )}
            </div>

            <div className="space-y-3">
              {(editSection === 'salary' ? salaryDraft : data.salaryMilestones).map((m, idx) => (
                <div key={idx} className="flex items-center gap-3 rounded-lg border p-3">
                  {editSection === 'salary' ? (
                    <>
                      <div className="flex-1 space-y-1">
                        <label className="text-xs text-muted-foreground">Day</label>
                        <Input type="number" value={m.day} onChange={e => updateSalaryField(idx, 'day', e.target.value)} className="h-8 text-sm" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <label className="text-xs text-muted-foreground">Reward</label>
                        <Input value={m.reward} onChange={e => updateSalaryField(idx, 'reward', e.target.value)} className="h-8 text-sm" />
                      </div>
                      <Button size="icon" variant="ghost" className="mt-5 shrink-0" onClick={() => removeSalaryMilestone(idx)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="font-bold text-primary">{String(m.day).padStart(2, '0')}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Reward milestone — Day {m.day}</p>
                        <p className="text-lg font-bold text-primary">{m.reward}</p>
                      </div>
                    </>
                  )}
                </div>
              ))}
              {editSection === 'salary' && (
                <Button size="sm" variant="outline" className="w-full" onClick={addSalaryMilestone}>
                  <Plus className="h-4 w-4 mr-1" />Add Milestone
                </Button>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-sm font-semibold">Hospitality Reward Terms</label>
              {editSection === 'salary' ? (
                <Textarea value={salaryTermsDraft} onChange={e => setSalaryTermsDraft(e.target.value)} className="text-sm" rows={3} />
              ) : (
                <p className="text-xs text-muted-foreground leading-relaxed">{data.salaryTerms}</p>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Membership Level Chart */}
        <AccordionItem value="membership" className="rounded-xl border bg-card px-5 shadow-sm">
          <AccordionTrigger className="py-5 hover:no-underline">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div className="text-left">
                <p className="font-display font-bold text-sm uppercase tracking-wide">Membership Level Chart</p>
                <p className="text-xs text-muted-foreground font-normal">Benefits and requirements for each level</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="flex justify-end mb-3">
              {editSection === 'membership' ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={cancelEdit}><X className="h-4 w-4 mr-1" />Cancel</Button>
                  <Button size="sm" onClick={() => saveEdit('membership')}><Save className="h-4 w-4 mr-1" />Save</Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => startEdit('membership')}><Pencil className="h-4 w-4 mr-1" />Edit</Button>
              )}
            </div>
            <div className="overflow-x-auto pb-2">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4 font-semibold text-muted-foreground">Level</th>
                    <th className="text-center py-2 px-2 font-semibold">Deposit</th>
                    <th className="text-center py-2 px-2 font-semibold">Tasks/Day</th>
                    <th className="text-center py-2 px-2 font-semibold">Commission</th>
                  </tr>
                </thead>
                <tbody>
                  {(editSection === 'membership' ? membershipDraft : data.membershipData).map((row, idx) => (
                    <tr key={row.level} className="border-b last:border-0">
                      {editSection === 'membership' ? (
                        <>
                          <td className="py-2 pr-2"><Input value={row.level} onChange={e => updateMembershipField(idx, 'level', e.target.value)} className="h-8 text-xs" /></td>
                          <td className="py-2 px-1"><Input value={row.deposit} onChange={e => updateMembershipField(idx, 'deposit', e.target.value)} className="h-8 text-xs text-center" /></td>
                          <td className="py-2 px-1"><Input type="number" value={row.dailyTasks} onChange={e => updateMembershipField(idx, 'dailyTasks', e.target.value)} className="h-8 text-xs text-center" /></td>
                          <td className="py-2 px-1"><Input value={row.commission} onChange={e => updateMembershipField(idx, 'commission', e.target.value)} className="h-8 text-xs text-center" /></td>
                        </>
                      ) : (
                        <>
                          <td className="py-3 pr-4 font-medium">{row.level}</td>
                          <td className="py-3 px-2 text-center">{row.deposit}</td>
                          <td className="py-3 px-2 text-center">{row.dailyTasks}</td>
                          <td className="py-3 px-2 text-center">{row.commission}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Membership Level Details */}
        <AccordionItem value="employee" className="rounded-xl border bg-card px-5 shadow-sm">
          <AccordionTrigger className="py-5 hover:no-underline">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div className="text-left">
                <p className="font-display font-bold text-sm uppercase tracking-wide">Membership Levels</p>
                <p className="text-xs text-muted-foreground font-normal">Manage the exact content shown for each membership level</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="flex justify-end mb-3">
              {editSection === 'employee' ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={cancelEdit}><X className="h-4 w-4 mr-1" />Cancel</Button>
                  <Button size="sm" onClick={() => saveEdit('employee')}><Save className="h-4 w-4 mr-1" />Save</Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => startEdit('employee')}><Pencil className="h-4 w-4 mr-1" />Edit</Button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(editSection === 'employee' ? employeeDraft : data.employeeLevels).map((lvl, lvlIdx) => (
                <div key={lvl.level} className="rounded-lg border p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`h-3 w-3 rounded-full ${badgeColors[lvl.level] || 'bg-primary'}`} />
                    <h4 className="font-display font-bold text-sm">{lvl.level}</h4>
                  </div>
                  <ul className="space-y-1.5">
                    {lvl.perks.map((p, perkIdx) => (
                      <li key={perkIdx} className="text-xs text-muted-foreground flex items-center gap-1.5">
                        {editSection === 'employee' ? (
                          <div className="flex items-center gap-1 w-full">
                            <Input value={p} onChange={e => updateEmployeePerk(lvlIdx, perkIdx, e.target.value)} className="h-7 text-xs flex-1" />
                            <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => removePerk(lvlIdx, perkIdx)}>
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <span className="h-1 w-1 rounded-full bg-primary shrink-0" />
                            {p}
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                  {editSection === 'employee' && (
                    <Button size="sm" variant="ghost" className="mt-2 h-7 text-xs w-full" onClick={() => addPerk(lvlIdx)}>
                      <Plus className="h-3 w-3 mr-1" />Add Perk
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
