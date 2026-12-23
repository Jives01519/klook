import { useEffect, useState } from 'react';
import { ChevronRight, Headset, MessageCircle, Send } from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchTelegramSupportUrlFromCloud,
  fetchWhatsAppNumberFromCloud,
  getTelegramSupportUrl,
  getWhatsAppNumber,
  subscribeTelegramSupportUrl,
  subscribeWhatsAppNumber,
} from '@/lib/userStore';

const supportAgents = [
  { name: 'Hotel Support 1', response: '< 1 min' },
  { name: 'Hotel Support 2', response: '< 2 mins' },
  { name: 'Hotel Support 3', response: '< 2 mins' },
];

function telegramHref(value: string): string {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && ['t.me', 'telegram.me'].includes(url.hostname.toLowerCase())
      ? url.toString()
      : '';
  } catch {
    return '';
  }
}

function whatsappHref(value: string): string {
  const phone = value.replace(/\D/g, '');
  return phone ? `https://wa.me/${phone}` : '';
}

function SupportCard({
  channel,
  href,
}: {
  channel: 'telegram' | 'whatsapp';
  href: string;
}) {
  const isTelegram = channel === 'telegram';
  const title = isTelegram ? 'Telegram Support' : 'WhatsApp Support';
  const Icon = isTelegram ? Send : MessageCircle;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`grid h-11 w-11 place-items-center rounded-full text-white ${isTelegram ? 'bg-sky-500' : 'bg-green-500'}`}>
            <Icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-bold text-slate-900">{title}</h2>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${href ? (isTelegram ? 'bg-sky-100 text-sky-800' : 'bg-green-100 text-green-800') : 'bg-slate-100 text-slate-600'}`}>
          {href ? 'Available 24/7' : 'Not configured'}
        </span>
      </div>

      <div className="space-y-3">
        {supportAgents.map(agent => (
          <div key={agent.name} className="flex min-h-[76px] items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 sm:px-4">
            <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600">
              <Headset className="h-6 w-6" aria-hidden="true" />
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900">{agent.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">Response time: {agent.response}</p>
            </div>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-white transition-colors sm:px-4 ${isTelegram ? 'bg-sky-500 hover:bg-sky-600' : 'bg-green-500 hover:bg-green-600'}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>Chat Now</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                title="This support channel has not been configured yet"
                className="inline-flex h-9 shrink-0 cursor-not-allowed items-center gap-2 rounded-lg bg-slate-200 px-3 text-xs font-semibold text-slate-500 sm:px-4"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>Chat Now</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function FAQ() {
  const [telegramUrl, setTelegramUrl] = useState(getTelegramSupportUrl);
  const [whatsappNumber, setWhatsappNumber] = useState(getWhatsAppNumber);

  useEffect(() => {
    let active = true;
    fetchTelegramSupportUrlFromCloud()
      .then(value => { if (active) setTelegramUrl(value); })
      .catch(error => {
        console.error('Unable to load Telegram support link:', error);
        if (active) toast.error('Unable to load Telegram support contact');
      });
    fetchWhatsAppNumberFromCloud()
      .then(value => { if (active) setWhatsappNumber(value); })
      .catch(error => {
        console.error('Unable to load WhatsApp support number:', error);
        if (active) toast.error('Unable to load WhatsApp support contact');
      });
    const unsubscribeTelegram = subscribeTelegramSupportUrl(value => {
      if (active) setTelegramUrl(value);
    });
    const unsubscribeWhatsApp = subscribeWhatsAppNumber(value => {
      if (active) setWhatsappNumber(value);
    });
    return () => {
      active = false;
      unsubscribeTelegram();
      unsubscribeWhatsApp();
    };
  }, []);

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 animate-fade-in">
      <header className="relative isolate flex min-h-[190px] items-center overflow-hidden rounded-3xl bg-gradient-to-r from-orange-50 via-orange-50 to-orange-100 px-6 py-8 sm:px-8 lg:min-h-[218px] lg:px-8">
        <div className="relative z-10 max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Hotel &amp; Stay Support</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
            Need help with a hotel listing, stay review, or hospitality reward? Connect with our support team 24/7 via Telegram or WhatsApp.
          </p>
        </div>
        <div aria-hidden="true" className="absolute -right-10 top-1/2 hidden h-72 w-72 -translate-y-1/2 rounded-full border-[34px] border-orange-100/70 sm:block" />
        <div aria-hidden="true" className="absolute right-8 top-1/2 hidden h-36 w-36 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-white text-orange-500 shadow-lg sm:grid">
          <Headset className="h-16 w-16" strokeWidth={1.5} />
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <SupportCard channel="telegram" href={telegramHref(telegramUrl)} />
        <SupportCard channel="whatsapp" href={whatsappHref(whatsappNumber)} />
      </div>
    </div>
  );
}
