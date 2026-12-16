import { beforeEach, describe, expect, it, vi } from 'vitest';
import { savePlatformSetting } from '@/lib/platformStateStore';

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from },
}));

describe('platform settings persistence', () => {
  beforeEach(() => {
    mocks.upsert.mockReset().mockResolvedValue({ error: null });
    mocks.from.mockReset().mockReturnValue({ upsert: mocks.upsert });
  });

  it('writes JSON settings to Supabase and rejects failed writes', async () => {
    const setting = { enabled: true, amount: 25 };

    await savePlatformSetting('registration_bonus', setting);

    expect(mocks.from).toHaveBeenCalledWith('platform_settings');
    expect(mocks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'registration_bonus', value: setting }),
      { onConflict: 'key' },
    );

    const error = new Error('write denied');
    mocks.upsert.mockResolvedValueOnce({ error });
    await expect(savePlatformSetting('registration_bonus', setting)).rejects.toBe(error);
  });
});
