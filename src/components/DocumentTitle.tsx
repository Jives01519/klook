import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const TITLES: Record<string, string> = {
  '/': 'Your world of joy',
  '/signin': 'Sign In',
  '/admin.html': 'Admin Sign In',
  '/signup': 'Sign Up',
  '/about': 'About',
  '/dashboard': 'Dashboard',
  '/dashboard/submit': 'Starting',
  '/dashboard/records': 'Records',
  '/dashboard/wallet': 'Wallet',
  '/dashboard/notifications': 'Notifications',
  '/dashboard/profile': 'Profile',
  '/dashboard/activities': 'Activity Info',
  '/dashboard/terms': 'Terms & Conditions',
  '/dashboard/faq': 'FAQ',
  '/dashboard/about': 'About',
  '/dashboard/certificate': 'Certificate',
  '/admin': 'Admin Dashboard',
  '/admin/tasks': 'Task Assignment',
  '/admin/users': 'Users',
  '/admin/training': 'Training',
  '/admin/payments': 'Payments',
  '/admin/admins': 'Manage Admins',
  '/admin/settings': 'Platform Settings',
  '/admin/chat': 'Live Chat',
  '/admin/announcements': 'Announcements',
  '/admin/warehouse': 'Product Warehouse',
};

const BRAND = 'Klook';

function titleFromPath(pathname: string): string {
  if (TITLES[pathname]) return TITLES[pathname];
  const seg = pathname.split('/').filter(Boolean).pop() || '';
  if (!seg) return BRAND;
  return seg
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

export default function DocumentTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = titleFromPath(pathname);
    const full = page === BRAND ? BRAND : `${page} | ${BRAND}`;
    document.title = full;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector) as HTMLMetaElement | null;
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', full);
    setMeta('meta[property="og:title"]', full);
    setMeta('meta[name="twitter:title"]', full);
    setMeta('meta[property="og:description"]', full);
    setMeta('meta[name="twitter:description"]', full);
  }, [pathname]);
  return null;
}