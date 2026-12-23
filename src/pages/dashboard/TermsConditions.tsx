import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const sections = [
  {
    title: 'I. Hotel Stay Review Activities',
    items: [
      '1.1) The Starting page assigns hotel listing review activities based on your membership level and account status.',
      '1.2) Each assignment may show a property name, destination, room imagery, and an indicative nightly rate or stay cost.',
      '1.3) These activities do not place, confirm, or pay for a real hotel reservation. Use the booking flow on the property or booking provider site to make an actual reservation.',
      '1.4) Reviews must be honest and based on a genuine stay or a clearly identified review of listing information. Do not claim personal experiences you did not have.',
      '1.5) Submit ratings and written feedback respectfully, accurately, and in accordance with applicable review policies.',
    ],
  },
  {
    title: 'II. Membership and Hospitality Rewards',
    items: [
      '2.1) Membership levels determine the activity allowance and reward rate shown in your account.',
      '2.2) Current reward rates are Normal 0.50%, Silver 0.75%, Gold 1.00%, Platinum 1.25%, and Diamond 1.50% unless the platform displays an updated rate.',
      '2.3) Rewards are calculated from eligible assigned stay-review activities and are credited after successful submission and platform validation.',
      '2.4) Premium stay bundles may include more than one property listing but are treated as one assigned activity where shown.',
      '2.5) Membership benefits and activity limits are displayed in the user panel and may change prospectively.',
    ],
  },
  {
    title: 'III. Account Balance and Withdrawals',
    items: [
      '3.1) Your Balance and Frozen Amount are shown separately in the user panel. Funds associated with a pending activity may remain frozen until that activity is completed or reviewed.',
      '3.2) Deposit and withdrawal requests must be submitted through the corresponding pages in your account.',
      '3.3) Check the selected cryptocurrency network and wallet address carefully before sending a deposit. Blockchain transfers may be irreversible.',
      '3.4) Withdrawals are subject to the account balance, membership limits, verification, platform operating hours, and any pending review requirements displayed to you.',
      '3.5) Do not send funds to an address provided outside the official account interface. Contact customer support if an address or transaction detail appears incorrect.',
      '3.6) Transaction completion times depend on the payment network and the receiving wallet provider.',
    ],
  },
  {
    title: 'IV. Account Security and Guest Privacy',
    items: [
      '4.1) Keep your login and withdrawal credentials private, use a unique password, and contact support promptly if you suspect unauthorized access.',
      '4.2) Do not use easily guessed passwords such as your birthday, identification number, or phone number.',
      '4.3) Share no personal guest, booking, or payment information in a public review or with anyone who is not authorized to receive it.',
      '4.4) One account is permitted per person unless the platform explicitly authorizes otherwise.',
      '4.5) You are responsible for activity performed through your account, subject to applicable law and platform support procedures.',
    ],
  },
  {
    title: 'V. Property Listings and Reviews',
    items: [
      '5.1) Hotel names, room descriptions, amenities, nightly rates, availability, and images may be supplied by property partners and can change without notice.',
      '5.2) An indicative rate shown for a review activity is informational and is not a confirmed room price or reservation.',
      '5.3) Property reviews must be relevant, respectful, and truthful. Do not post fabricated reviews, personal information, or content that violates a property or platform policy.',
      '5.4) Report inaccurate listing details or inappropriate review content to customer support for follow-up.',
      '5.5) Klook hotel partnership and hospitality reward features do not guarantee room availability, a booking, or a particular reward amount.',
    ],
  },
  {
    title: 'VI. Deposits',
    items: [
      '6.1) Only deposit an amount you can afford and that you understand may be subject to the withdrawal and review rules shown in your account.',
      '6.2) Verify the deposit address and network shown on the Deposit page before transferring funds.',
      '6.3) If a deposit is not reflected in your account, contact customer support with the transaction reference.',
    ],
  },
  {
    title: 'VII. Hotel Partners',
    items: [
      '7.1) Hotel partners are responsible for keeping property descriptions, room details, photos, and nightly rates accurate and current.',
      '7.2) A hotel partner may request a correction or review of content concerning its property. We may investigate and take action under applicable platform policies.',
      '7.3) Actual reservations, cancellations, check-in requirements, taxes, and property services are governed by the booking provider and the property terms shown at booking.',
    ],
  },
  {
    title: 'VIII. Invitations and Referrals',
    items: [
      '8.1) Invitation and referral features are available according to the eligibility requirements displayed in your account.',
      '8.2) Referral rewards, where enabled, are calculated using the terms shown in the referral feature and may be changed prospectively.',
      '8.3) Do not create duplicate accounts or use invitations to misrepresent a guest, hotel, booking, or review.',
    ],
  },
  {
    title: 'IX. Support and Operating Hours',
    items: [
      '9.1) Platform and customer-support availability is shown in the user panel and may vary by region.',
      '9.2) Withdrawal processing is available during the operating hours shown on the Withdraw page.',
      '9.3) Contact customer support through the listed official channels if you have a question about a hotel listing, stay review, reward, or transaction.',
    ],
  },
];

export default function TermsConditions() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="font-display text-2xl font-bold">Terms and Conditions</h1>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6 space-y-6">
        {sections.map((section) => (
          <div key={section.title}>
            <h2 className="font-display text-base font-bold text-primary mb-3">{section.title}</h2>
            <ul className="space-y-2">
              {section.items.map((item, i) => (
                <li key={i} className="text-sm text-foreground/80 leading-relaxed pl-2">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
