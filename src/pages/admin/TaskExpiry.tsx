import { ArrowLeft, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Switch } from '@/components/ui/switch';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { fetchPlatformSetting, savePlatformSetting, subscribePlatformSetting } from '@/lib/platformStateStore';

const AUTO_REASSIGN_KEY = 'task_expiry_auto_reassign';

export default function TaskExpiry() {
  const navigate = useNavigate();
  const [autoReassign, setAutoReassign] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPlatformSetting(AUTO_REASSIGN_KEY, true)
      .then(value => { if (active) setAutoReassign(value); })
      .catch(error => {
        console.error('Unable to load auto-reassignment setting:', error);
        toast.error('Failed to load auto-reassignment setting');
      })
      .finally(() => { if (active) setLoading(false); });
    const unsubscribe = subscribePlatformSetting<boolean>(AUTO_REASSIGN_KEY, value => {
      if (value !== null) setAutoReassign(value);
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  const handleAutoReassignChange = async (enabled: boolean) => {
    setSaving(true);
    try {
      await savePlatformSetting(AUTO_REASSIGN_KEY, enabled);
      setAutoReassign(enabled);
      toast.success(enabled ? 'Auto-reassignment enabled' : 'Auto-reassignment disabled');
    } catch (error) {
      console.error('Unable to save auto-reassignment setting:', error);
      toast.error('Auto-reassignment setting could not be saved');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}><ArrowLeft className="h-5 w-5" /></Button>
        <h1 className="font-display text-xl font-bold">Task Expiry</h1>
      </div>
      <p className="text-sm text-muted-foreground">Configure auto-reassignment of expired tasks.</p>
      <div className="rounded-xl border bg-card p-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Auto-reassign expired tasks</p>
          <p className="text-xs text-muted-foreground">Automatically reassign tasks that are not completed within 24 hours</p>
        </div>
        <Switch checked={autoReassign} disabled={loading || saving} onCheckedChange={handleAutoReassignChange} />
      </div>
    </div>
  );
}
