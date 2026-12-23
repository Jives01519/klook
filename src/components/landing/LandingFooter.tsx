import { Apple, Globe2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import LanguageSelector from '@/components/LanguageSelector';
import KlookLogo from '@/components/KlookLogo';

const footerColumns = [
  {
    title: 'About Klook',
    links: [
      { label: 'About us', href: '/about' },
      { label: 'Klook blog', href: '#explore-more' },
      { label: 'Careers', href: '#footer' },
    ],
  },
  {
    title: 'Partnerships',
    links: [
      { label: 'List your property', href: '#footer' },
      { label: 'Hotel partnerships', href: '#footer' },
      { label: 'Klook for business', href: '#footer' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Help center', href: 'mailto:support@klook.com' },
      { label: 'Contact us', href: 'mailto:support@klook.com' },
      { label: 'Booking support', href: 'mailto:support@klook.com' },
    ],
  },
  {
    title: 'Terms of use',
    links: [
      { label: 'Terms & conditions', href: '/dashboard/terms' },
      { label: 'Privacy policy', href: '/dashboard/terms' },
      { label: 'Cookie policy', href: '/dashboard/terms' },
    ],
  },
];

const paymentChannels = [
  { name: 'Visa', mark: <span className="payment-channel__visa">VISA</span> },
  { name: 'Mastercard', mark: <span className="payment-channel__mastercard"><i /><i /></span> },
  { name: 'American Express', mark: <span className="payment-channel__amex"><b>AMERICAN</b><b>EXPRESS</b></span> },
  { name: 'JCB', mark: <span className="payment-channel__jcb"><b>J</b><b>C</b><b>B</b></span> },
  { name: 'UnionPay', mark: <span className="payment-channel__unionpay"><b>UP</b><small>UnionPay</small></span> },
  { name: 'Discover', mark: <span className="payment-channel__discover">DISC<span>O</span>VER</span> },
  { name: 'Diners Club', mark: <span className="payment-channel__diners"><b>D</b><small>DINERS CLUB</small></span> },
  { name: 'Apple Pay', mark: <span className="payment-channel__apple"><Apple size={15} strokeWidth={2.5} /> Pay</span> },
  { name: 'Google Pay', mark: <span className="payment-channel__google"><b>G</b> Pay</span> },
  { name: 'PayPal', mark: <span className="payment-channel__paypal"><b>P</b> PayPal</span> },
];

export default function LandingFooter() {
  return (
    <footer id="footer" className="border-t border-klook-line bg-white text-klook-ink">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:grid-cols-[1.4fr_repeat(4,1fr)] lg:gap-10 lg:px-8">
        <div className="col-span-2 md:col-span-3 lg:col-span-1">
          <KlookLogo imageClassName="h-10" />
          <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600">Find places to stay and little moments of joy, wherever your travels take you.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 rounded-lg border border-klook-line px-3 py-2 text-xs font-semibold text-slate-700">
              <Globe2 size={15} className="text-primary" />
              <select aria-label="Footer currency" defaultValue="USD" className="bg-transparent outline-none">
                <option value="USD">USD</option><option value="EUR">EUR</option><option value="JPY">JPY</option><option value="SGD">SGD</option>
              </select>
            </label>
            <span className="rounded-lg border border-klook-line px-3 py-2"><LanguageSelector /></span>
          </div>
        </div>

        {footerColumns.map(column => (
          <div key={column.title} className="min-w-0">
            <h2 className="mb-4 text-sm font-bold text-slate-900">{column.title}</h2>
            <ul className="space-y-3">
              {column.links.map(link => (
                <li key={link.label}>
                  {link.href.startsWith('/') ? (
                    <Link to={link.href} className="text-sm text-slate-600 transition hover:text-primary">{link.label}</Link>
                  ) : (
                    <a href={link.href} className="text-sm text-slate-600 transition hover:text-primary">{link.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="col-span-2 border-t border-klook-line pt-6 md:col-span-3 lg:col-span-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Payment channels</h2>
          <div className="payment-channel-list" aria-label="Accepted payment methods">
            {paymentChannels.map(({ name, mark }) => (
              <span key={name} className="payment-channel" aria-label={name} title={name}>
                {mark}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-klook-line">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <p>© 2014-2026 Klook. All rights reserved.</p>
          <p>Travel more. Stay somewhere wonderful.</p>
        </div>
      </div>
    </footer>
  );
}
