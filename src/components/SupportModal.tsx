import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCheck, FileText, Headset, Maximize2, MessageCircle, Minimize2, Paperclip, Send, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import ChatImage from '@/components/ChatImage';
import ChatMessageContent from '@/components/chat/ChatMessageContent';
import { supabase } from '@/integrations/supabase/client';
import { fetchWhatsAppNumberFromCloud, subscribeWhatsAppNumber } from '@/lib/userStore';
import type { ChatMessage } from '@/lib/chatStore';
import {
  fileToBase64,
  getConversationMessages,
  getOrCreateGuestChatId,
  loadChatMessages,
  loadGuestMessages,
  markMessagesAsRead,
  sendMessage,
} from '@/lib/chatStore';

interface SupportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bottomNavVisible?: boolean;
}

const CONSENT_KEY = 'klook_support_chat_consent';
const quickReplies = ['Help with a booking', 'Talk to a person', "I'm planning a trip"];

export default function SupportModal({ open, onOpenChange, bottomNavVisible = false }: SupportModalProps) {
  const { user } = useAuth();
  const [consentAccepted, setConsentAccepted] = useState(() => {
    try {
      return localStorage.getItem(CONSENT_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [error, setError] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const userId = user?.id || getOrCreateGuestChatId();
  const isGuest = !user;
  const userName = user?.name || 'Website visitor';

  useEffect(() => {
    let active = true;
    fetchWhatsAppNumberFromCloud()
      .then(number => { if (active) setWhatsappNumber(number); })
      .catch(loadError => console.error('Unable to load WhatsApp support number:', loadError));
    const unsubscribe = subscribeWhatsAppNumber(number => setWhatsappNumber(number));
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!open || !consentAccepted || !userId) return;
    let cancelled = false;
    let reloadTimer: ReturnType<typeof setTimeout> | null = null;

    const load = async () => {
      if (isGuest) {
        const guestMessages = await loadGuestMessages(userId);
        if (!cancelled) {
          setMessages(guestMessages);
          setError('');
        }
        return;
      }

      await loadChatMessages(userId);
      await markMessagesAsRead(userId, userId);
      if (!cancelled) {
        setMessages(getConversationMessages(userId));
        setError('');
      }
    };

    const scheduleLoad = () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => {
        load().catch((loadError) => {
          console.error('Unable to refresh support chat:', loadError);
          if (!cancelled) setError('We could not load your chat history. Please try again.');
        });
      }, 500);
    };

    load().catch((loadError) => {
      console.error('Unable to load support chat:', loadError);
      if (!cancelled) setError('We could not load your chat history. Please try again.');
    });
    const channel = supabase
      .channel(`support-widget-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: `conversation_id=eq.${userId}` }, scheduleLoad)
      .subscribe();
    const interval = isGuest ? setInterval(() => {
      load().catch((loadError) => {
        console.error('Unable to refresh support chat:', loadError);
        if (!cancelled) setError('We could not load your chat history. Please try again.');
      });
    }, 10000) : null;

    return () => {
      cancelled = true;
      if (reloadTimer) clearTimeout(reloadTimer);
      if (interval) clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [open, consentAccepted, userId, isGuest]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpenChange]);

  const acceptConsent = () => {
    try {
      localStorage.setItem(CONSENT_KEY, 'true');
    } catch (storageError) {
      console.error('Unable to save support chat consent:', storageError);
    }
    setConsentAccepted(true);
    setError('');
  };

  const handleSend = async () => {
    const message = text.trim();
    if (!consentAccepted || !message || isSending) return;

    setIsSending(true);
    setError('');
    try {
      const sent = await sendMessage({
        conversationId: userId,
        senderId: userId,
        senderName: userName,
        text: message,
      });
      if (!sent) throw new Error('Chat service did not confirm the message.');
      setMessages((current) => [...current, sent]);
      setText('');
    } catch (sendError) {
      console.error('Unable to deliver support message:', sendError);
      setError('We could not send your message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !consentAccepted || isSending) return;
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    if (!isImage && !isPdf) {
      setError('Please attach an image or PDF file.');
      event.target.value = '';
      return;
    }

    setIsSending(true);
    setError('');
    try {
      const fileUrl = await fileToBase64(file);
      const sent = await sendMessage({
        conversationId: userId,
        senderId: userId,
        senderName: userName,
        text: '',
        fileUrl,
        fileName: file.name,
        fileType: isImage ? 'image' : 'pdf',
      });
      if (!sent) throw new Error('Chat service did not confirm the attachment.');
      setMessages((current) => [...current, sent]);
    } catch (sendError) {
      console.error('Unable to deliver support attachment:', sendError);
      setError('We could not send that attachment. Please try again.');
    } finally {
      setIsSending(false);
      event.target.value = '';
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="support-chat-title"
      className={`pointer-events-auto fixed z-[100] flex flex-col overflow-hidden border border-[#e4e5ef] bg-white text-[#20212b] shadow-[0_12px_48px_rgba(13,16,50,0.28)] ${
        isMaximized
          ? 'inset-3 rounded-2xl'
          : `${bottomNavVisible ? 'bottom-[calc(6rem+env(safe-area-inset-bottom))]' : 'bottom-6'} right-4 h-[min(600px,calc(100dvh-56px))] w-[min(516px,calc(100vw-32px))] rounded-2xl sm:bottom-6 sm:right-6`
      }`}
    >
      <header className="flex h-[90px] shrink-0 items-center gap-3 bg-[#FF5B00] px-4 text-white">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#e65200]">
          <Headset className="h-6 w-6" aria-hidden="true" />
          <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#FF5B00] bg-[#35c978]" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="support-chat-title" className="truncate text-sm font-bold sm:text-base">Klook support</h2>
          <p className="text-xs text-white/75">We&apos;re here to help</p>
        </div>
        <button
          type="button"
          onClick={() => setIsMaximized((value) => !value)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-white/90 hover:bg-white/10 sm:h-9 sm:w-9"
          aria-label={isMaximized ? 'Restore chat size' : 'Expand chat'}
        >
          {isMaximized ? <Minimize2 className="h-4 w-4 sm:h-5 sm:w-5" /> : <Maximize2 className="h-4 w-4 sm:h-5 sm:w-5" />}
        </button>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-white/90 hover:bg-white/10 sm:h-9 sm:w-9"
          aria-label="Close support chat"
        >
          <X className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto bg-white px-4 py-5 sm:px-5">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF5B00] text-white">
            <Headset className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <p className="w-fit max-w-[330px] rounded-2xl rounded-tl-md bg-[#f2f2f4] px-4 py-3 text-sm leading-5">
              Planning a hotel stay? We can help with destinations, bookings, or your trip.
            </p>
            <p className="w-fit max-w-[330px] rounded-2xl rounded-tl-md bg-[#f2f2f4] px-4 py-3 text-sm leading-5">
              What brings you by today?
            </p>
          </div>
        </div>

        <div className="ml-[50px] flex flex-wrap gap-2">
          {quickReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              disabled={!consentAccepted}
              onClick={() => setText(reply)}
              className="rounded-xl border border-[#e5e7eb] px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-[#FF5B00] hover:text-[#e65200] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {reply}
            </button>
          ))}
        </div>
        {consentAccepted && whatsappNumber && (
          <a
            href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="ml-[50px] inline-flex items-center gap-1.5 text-xs font-medium text-[#e65200] hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Chat with us on WhatsApp
          </a>
        )}

        {messages.map((message) => {
          const isMe = message.senderId === userId;
          return (
            <div key={message.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${isMe ? 'rounded-br-md bg-[#FF5B00] text-white' : 'rounded-bl-md bg-[#f2f2f4] text-[#20212b]'}`}>
                {!isMe && <p className="mb-1 text-xs font-semibold opacity-70">{message.senderName}</p>}
                {message.fileUrl && message.fileType === 'image' && (
                  <ChatImage src={message.fileUrl} alt={message.fileName} className="mb-1 max-h-48 max-w-full rounded-lg object-cover" />
                )}
                {message.fileUrl && message.fileType === 'pdf' && (
                  <a href={message.fileUrl} download={message.fileName} className="mb-1 flex items-center gap-2 text-xs underline">
                    <FileText className="h-4 w-4" />{message.fileName}
                  </a>
                )}
                {message.text && <ChatMessageContent text={message.text} />}
                <div className={`mt-1 flex items-center gap-1 ${isMe ? 'justify-end' : ''}`}>
                  <span className="text-[10px] opacity-60">
                    {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {isMe && (message.read ? <CheckCheck className="h-3 w-3 text-blue-200" /> : <Check className="h-3 w-3 opacity-60" />)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {!consentAccepted ? (
        <div className="shrink-0 border-t border-[#eeeef1] bg-[#f7f5f4] px-5 py-5 text-center sm:px-7">
          <p className="text-sm leading-7 text-[#526b88]">
            This chat service uses a cookie to interact with you and maintain your chat history. Our service provider will monitor and record this chat for quality assurance (see their{' '}
            <a className="text-blue-700 underline" href="https://www.klook.com/privacy/" target="_blank" rel="noreferrer">Privacy Policy</a>).
          </p>
          <button
            type="button"
            onClick={acceptConsent}
            className="mt-4 rounded-full bg-[#FF5B00] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#e65200]"
          >
            I agree
          </button>
        </div>
      ) : (
        <form
          className="shrink-0 border-t border-[#e9e9ee] bg-white p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSend();
          }}
        >
          {error && <p role="alert" className="mb-2 px-2 text-xs font-medium text-red-600">{error}</p>}
          <div className="flex items-end gap-2">
            <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFile} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={isSending}
              aria-label="Attach image or PDF"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#6b7280] hover:bg-[#f2f2f4] disabled:opacity-50"
            >
              <Paperclip className="h-5 w-5" />
            </button>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Type a message..."
              aria-label="Type a message"
              rows={1}
              className="max-h-28 min-h-10 flex-1 resize-none rounded-2xl border border-[#dedee5] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#FF5B00]"
            />
            <button
              type="submit"
              disabled={!text.trim() || isSending}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF5B00] text-white hover:bg-[#e65200] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}
    </section>,
    document.body,
  );
}
