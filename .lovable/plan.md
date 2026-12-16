## Goal
Introduce a new **Trial** membership tier that sits before Normal, with its own warehouse group, a 0.5% commission, $5–$15 product price range, $25 minimum start balance, and an admin toggle that auto-assigns Trial + $25 bonus to all new users when enabled.

## Scope of changes

### 1. Membership type
**`src/types/membership.ts`**
- Add `'trial'` to `MembershipLevel` union.
- `MEMBERSHIP_LIMITS.trial = 50` (2 sub-groups × 25 products).
- `MEMBERSHIP_LABELS.trial = 'Trial'`.

### 2. Warehouse data (Product Warehouse admin page)
**`src/pages/admin/ProductWarehouse.tsx`**
- Add `trialProducts` array (~50 unique items, each priced $5–$15).
- Add `trial` to `levelProductSets`, `levelConfig` (`{ count: 25, commission: 0.5 }`), `levelPriceRange` (`{ min: 5, max: 15 }`), `levelImageThemes`.
- Update `buildWarehouseLevel` so Trial generates **only 1 day with groups A & B (25 each)** instead of 5 days × 2 groups. Add a `dayCount` per level (trial: 1, others: 5) in `levelConfig`.
- Update the UI loop that renders `Array.from({length: 5})` to use `levelConfig[activeLevel].dayCount`.
- Render Trial tab first in the level Tabs.
- Premium products: add empty `trial: []` entry in `defaultPremiumProducts`.

### 3. Carousel / CMS levels
**`src/lib/contentStore.ts`**, **`src/pages/admin/CarouselPosters.tsx`**
- Add `'trial'` to `MEMBERSHIP_LEVELS` (or skip if separate). Add empty/default carousel products for trial.

### 4. Task Submission (user side)
**`src/pages/dashboard/TaskSubmission.tsx`**
- For trial users: enforce **minimum balance $25** before starting; show a clear "Deposit $25 to start trial" gate if below.
- Cap submissions at 25 per group, two groups (= 50 total). Commission stays 0.5% per product (already inherited from warehouse).
- Hide premium-combo flow for trial (no premium products).

### 5. Platform Settings — Trial toggle
**`src/pages/admin/PlatformSettings.tsx`**, **`src/lib/platformStateStore.ts`**
- Add `trial_enabled` key in `platform_settings` table (no migration needed; table already exists).
- New helper: `fetchTrialEnabled()`, `saveTrialEnabled(enabled)`, `subscribeTrialEnabled(cb)`.
- Add a switch in PlatformSettings UI: "Enable Trial tier for new registrations".

### 6. Sign-up flow → auto-assign Trial + $25 bonus
**`src/pages/SignUp.tsx`** (+ `src/context/AuthContext.tsx` if needed)
- On successful registration, read `trial_enabled`. If true:
  - Set new profile `membership = 'trial'`.
  - Set `balance = 25` (starting bonus) via existing `initial_balance` user-metadata path.
  - Record a transaction row "Trial starting bonus +$25" via `transactionStore` for audit.
- If false: keep current default (Normal, balance 0).

### 7. Admin user management label
**`src/pages/admin/AdminUsers.tsx`** (and `MembershipBadge.tsx`)
- Display "Trial" badge with a distinctive color (e.g. slate/teal).

### 8. Misc surfaces that switch on level
- `MembershipBadge.tsx`: add color/style for trial.
- Any `MEMBERSHIP_LIMITS`/level dropdowns in admin pages (TaskAssignment, TaskQuotas, TaskExpiry, EventsRewards): trial appears in the list automatically once added to the type — verified visually.

## Technical notes
- No DB schema changes required; `platform_settings.value` is JSONB and `profiles.membership` is text.
- Trial is a 1-day tier; existing code that hard-codes `for (let d = 1; d <= 5; d++)` is replaced with `levelConfig[level].dayCount`.
- Existing users keep their level. Only **future** sign-ups (when trial is enabled) start as trial.
- Trial users upgrading to Normal (manual deposit or admin promote) will reset lifetime submissions via existing trigger.

## Out of scope
- Auto-upgrade from Trial to Normal after completing all 50 tasks (can be added later if requested).
- Migrating existing Normal users to Trial.
