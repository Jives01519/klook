import { getTaskSetProfitRangeError, type ProductSubmissionRecord } from '@/lib/submissionStore';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const priorSubmissions = (profits: number[], isPremium = false): ProductSubmissionRecord[] =>
  profits.map((profit, index) => ({
    id: String(index),
    userId: 'user',
    productName: `Product ${index}`,
    productImage: '',
    cost: 0,
    commission: 0,
    profit,
    submittedAt: '',
    group: 'Day 1 A',
    isPremium,
  }));

describe('task-set hotel stay review profit validation', () => {
  it.each([
    ['normal', 5, 8],
    ['silver', 22, 35],
    ['gold', 45, 75],
    ['platinum', 85, 105],
    ['diamond', 150, 200],
  ] as const)('uses the configured %s range inclusively', (membership, min, max) => {
    const validate = (profit: number) => getTaskSetProfitRangeError({
      previousSubmissions: [],
      currentProfit: profit,
      currentIsPremium: false,
      membership,
      submissionLimit: 1,
    });

    expect(validate(min)).toBeNull();
    expect(validate(max)).toBeNull();
    expect(validate(min - 0.01)).toContain(`$${min}–$${max}`);
    expect(validate(max + 0.01)).toContain(`$${min}–$${max}`);
  });

  it('does not enforce the range before the final task in the set', () => {
    expect(getTaskSetProfitRangeError({
      previousSubmissions: priorSubmissions([4]),
      currentProfit: 0.25,
      currentIsPremium: false,
      membership: 'normal',
      submissionLimit: 3,
    })).toBeNull();
  });

  it('bypasses the range if a premium combo is already submitted or is being submitted', () => {
    const alreadyHasCombo = getTaskSetProfitRangeError({
      previousSubmissions: priorSubmissions([0.25, 0.5]).map((submission, index) => ({
        ...submission,
        isPremium: index === 1,
      })),
      currentProfit: 0.25,
      currentIsPremium: false,
      membership: 'normal',
      submissionLimit: 3,
    });
    const currentIsCombo = getTaskSetProfitRangeError({
      previousSubmissions: priorSubmissions([0.25]),
      currentProfit: 0.25,
      currentIsPremium: true,
      membership: 'normal',
      submissionLimit: 2,
    });

    expect(alreadyHasCombo).toBeNull();
    expect(currentIsCombo).toBeNull();
  });
});
