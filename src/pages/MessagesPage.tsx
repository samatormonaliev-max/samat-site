import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Check, ImagePlus, QrCode, Send, Tag, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  apiRequest,
  compressImageToDataUrl,
  formatKgs,
  formatRelativeDate,
  uploadCompressedImage,
} from '../lib/api.ts';
import type { ConversationSummary, Message } from '../types/marketplace.ts';

export function MessagesPage() {
  const { t, user, token, socket, refreshUnread } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(searchParams.get('conversation'));
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(
    Boolean(searchParams.get('conversation')),
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showOfferBar, setShowOfferBar] = useState(false);
  const [offerInput, setOfferInput] = useState('');
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [qrModalAmount, setQrModalAmount] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = async () => {
    if (!token) return;
    const res = await apiRequest<{ conversations: ConversationSummary[] }>('/api/conversations', {
      token,
    });
    setConversations(res.conversations);
    if (!activeId && res.conversations.length > 0) {
      setActiveId(res.conversations[0].id);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [token]);

  useEffect(() => {
    if (!token || !activeId) return;
    setSearchParams({ conversation: activeId }, { replace: true });
    setShowOfferBar(false);
    apiRequest<{ messages: Message[] }>(`/api/conversations/${activeId}/messages`, { token })
      .then((res) => {
        setMessages(res.messages);
        refreshUnread();
        setConversations((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, unreadCount: 0 } : c)),
        );
      });

    if (socket) {
      socket.emit('conversation:join', activeId);
    }
  }, [activeId, token, socket]);

  useEffect(() => {
    if (!socket) return;
    const handleNew = (msg: Message) => {
      if (msg.conversationId === activeId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        socket.emit('message:read', activeId);
      }
      loadConversations();
    };
    const handleUpdated = () => {
      loadConversations();
    };
    const handleOfferUpdated = (payload: {
      conversationId: string;
      messageId: string;
      status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
    }) => {
      if (payload.conversationId === activeId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === payload.messageId && m.offer
              ? { ...m, offer: { ...m.offer, status: payload.status } }
              : m,
          ),
        );
      }
      loadConversations();
    };
    socket.on('message:new', handleNew);
    socket.on('conversation:updated', handleUpdated);
    socket.on('offer:updated', handleOfferUpdated);
    return () => {
      socket.off('message:new', handleNew);
      socket.off('conversation:updated', handleUpdated);
      socket.off('offer:updated', handleOfferUpdated);
    };
  }, [socket, activeId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (
    text: string,
    imageUrl: string | null = null,
    offerAmountKgs: number | null = null,
  ) => {
    if (!token || !activeId) return;
    if (!text.trim() && !imageUrl && !offerAmountKgs) return;
    setSending(true);
    try {
      if (socket && socket.connected && !offerAmountKgs) {
        await new Promise<void>((resolve, reject) => {
          socket.emit(
            'message:send',
            { conversationId: activeId, text, imageUrl },
            (ack: { ok: boolean; message?: Message; error?: string }) => {
              if (ack?.ok && ack.message) {
                setMessages((prev) =>
                  prev.some((m) => m.id === ack.message!.id) ? prev : [...prev, ack.message!],
                );
                resolve();
              } else {
                reject(new Error(ack?.error || 'Failed to send'));
              }
            },
          );
        });
      } else {
        const res = await apiRequest<{ message: Message }>(
          `/api/conversations/${activeId}/messages`,
          {
            method: 'POST',
            token,
            body: { text, imageUrl, offerAmountKgs },
          },
        );
        setMessages((prev) =>
          prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message],
        );
      }
      setDraft('');
      setOfferInput('');
      setShowOfferBar(false);
    } finally {
      setSending(false);
    }
  };

  const handleRespondOffer = async (messageId: string, action: 'ACCEPT' | 'DECLINE') => {
    if (!token || !activeId || respondingId) return;
    setRespondingId(messageId);
    try {
      const res = await apiRequest<{ message: Message }>(
        `/api/conversations/${activeId}/offers/${messageId}/respond`,
        {
          method: 'POST',
          token,
          body: { action },
        },
      );
      setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
      loadConversations();
    } finally {
      setRespondingId(null);
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token || !activeId) return;
    setUploadingImage(true);
    try {
      const compressed = await compressImageToDataUrl(file, 1080, 0.8);
      const uploaded = await uploadCompressedImage(compressed, token);
      await sendMessage('', uploaded.url);
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  if (!token || !user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
          {t.messages.title}
        </h1>
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-2 mb-6">
          Sign in to message sellers and coordinate campus meetups in real time.
        </p>
        <Link
          to="/login"
          className="px-5 py-2.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
        >
          {t.nav.signIn}
        </Link>
      </div>
    );
  }

  const activeConversation = conversations.find((c) => c.id === activeId) || null;

  const showThreadOnMobile = Boolean(mobileShowThread && activeConversation);

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-6 py-4 sm:py-8">
      <h1
        className={`font-display text-xl sm:text-2xl font-bold text-[#0B1310] dark:text-white mb-4 sm:mb-6 ${
          showThreadOnMobile ? 'hidden lg:block' : ''
        }`}
      >
        {t.messages.title}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 overflow-hidden min-h-[460px] lg:min-h-[540px]">
        {/* Left: Conversation List */}
        <div
          className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#DDE5E0] dark:border-white/8 divide-y divide-[#DDE5E0] dark:divide-white/8 overflow-y-auto max-h-[calc(100dvh-13rem)] lg:max-h-[560px] ${
            showThreadOnMobile ? 'hidden lg:block' : 'block'
          }`}
        >
          {conversations.length === 0 ? (
            <div className="p-6 text-sm text-[#52605A] dark:text-[#9CA3AF]">
              {t.messages.emptyList}
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  setActiveId(conv.id);
                  setMobileShowThread(true);
                }}
                className={`w-full min-h-[64px] p-4 text-left transition-colors flex items-start justify-between gap-3 ${
                  conv.id === activeId
                    ? 'bg-[#059669]/10'
                    : 'hover:bg-[#F6F8F7] dark:hover:bg-white/4'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#0B1310] dark:text-white truncate">
                      {conv.otherParticipant.name}
                    </span>
                    {conv.otherParticipant.isStudentVerified && (
                      <BadgeCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#059669] dark:text-[#10B981] truncate mt-0.5">
                    {conv.productTitle} · {formatKgs(conv.productPriceKgs)}
                  </p>
                  <p className="text-xs text-[#52605A] dark:text-[#9CA3AF] truncate mt-1">
                    {conv.lastMessage?.offer
                      ? `${t.messages.proposedPrice}: ${formatKgs(conv.lastMessage.offer.amountKgs)}`
                      : conv.lastMessage?.text ||
                        (conv.lastMessage?.imageUrl ? 'Photo' : 'New chat')}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="font-mono tabular-nums text-[11px] text-[#52605A] dark:text-[#9CA3AF]">
                    {formatRelativeDate(conv.updatedAt)}
                  </span>
                  {conv.unreadCount > 0 && (
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-[#059669] dark:text-[#10B981]">
                      {conv.unreadCount} {t.messages.unread}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>

        {/* Right: Active Thread */}
        <div
          className={`lg:col-span-8 flex-col h-[calc(100dvh-10.5rem)] min-h-[420px] lg:h-[560px] ${
            showThreadOnMobile ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeConversation ? (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#52605A] dark:text-[#9CA3AF]">
              {t.messages.selectThread}
            </div>
          ) : (
            <>
              <div className="px-3 sm:px-5 py-3 border-b border-[#DDE5E0] dark:border-white/8 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label={t.messages.backToChats}
                  className="lg:hidden min-h-[40px] px-2.5 rounded-lg border border-[#DDE5E0] dark:border-white/10 inline-flex items-center gap-1 text-xs font-semibold text-[#0B1310] dark:text-white shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.messages.backToChats}</span>
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#0B1310] dark:text-white truncate">
                      {activeConversation.otherParticipant.name}
                    </span>
                    {activeConversation.otherParticipant.isStudentVerified && (
                      <BadgeCheck className="w-4 h-4 text-[#10B981] shrink-0" />
                    )}
                  </div>
                  <Link
                    to={`/products/${activeConversation.productId}`}
                    className="text-xs text-[#059669] dark:text-[#10B981] hover:underline truncate block"
                  >
                    {activeConversation.productTitle} ·{' '}
                    {formatKgs(activeConversation.productPriceKgs)}
                  </Link>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 flex flex-col gap-3">
                {messages.map((msg) => {
                  const mine = msg.senderId === user.id;
                  if (msg.offer) {
                    const offer = msg.offer;
                    const isAccepted = offer.status === 'ACCEPTED';
                    const isDeclined = offer.status === 'DECLINED';
                    const canRespond = offer.status === 'PENDING' && !mine;
                    const canPayQr =
                      isAccepted &&
                      activeConversation.buyerId === user.id &&
                      Boolean(activeConversation.productPaymentQrUrl);

                    return (
                      <div
                        key={msg.id}
                        className={`max-w-[84%] sm:max-w-[70%] rounded-xl border p-4 flex flex-col gap-2.5 ${
                          mine ? 'self-end' : 'self-start'
                        } ${
                          isAccepted
                            ? 'bg-[#059669]/12 border-[#10B981]'
                            : isDeclined
                            ? 'bg-[#F6F8F7] dark:bg-[#161D1A] border-[#DDE5E0] dark:border-white/10 opacity-80'
                            : 'bg-[#FACC15]/10 border-[#FACC15]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1310] dark:text-white">
                            <Tag className="w-3.5 h-3.5 text-[#10B981]" />
                            <span>{t.messages.proposedPrice}</span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              isAccepted
                                ? 'bg-[#10B981] text-[#080D0B]'
                                : isDeclined
                                ? 'bg-[#DC2626]/15 text-[#DC2626] dark:text-red-400'
                                : 'bg-[#FACC15] text-[#080D0B]'
                            }`}
                          >
                            {isAccepted
                              ? t.messages.offerAccepted
                              : isDeclined
                              ? t.messages.offerDeclined
                              : t.messages.offerPending}
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono tabular-nums text-xl font-bold text-[#059669] dark:text-[#10B981]">
                            {formatKgs(offer.amountKgs)}
                          </span>
                          {offer.originalPriceKgs > offer.amountKgs && (
                            <span className="font-mono tabular-nums text-xs line-through text-[#52605A] dark:text-[#9CA3AF]">
                              {formatKgs(offer.originalPriceKgs)}
                            </span>
                          )}
                        </div>

                        {msg.text && (
                          <p className="text-xs text-[#3A4641] dark:text-[#D1D5DB] whitespace-pre-wrap">
                            {msg.text}
                          </p>
                        )}

                        {canRespond && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={respondingId === msg.id}
                              onClick={() => handleRespondOffer(msg.id, 'ACCEPT')}
                              className="flex-1 h-9 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.messages.acceptOffer}</span>
                            </button>
                            <button
                              type="button"
                              disabled={respondingId === msg.id}
                              onClick={() => handleRespondOffer(msg.id, 'DECLINE')}
                              className="h-9 px-3 rounded-lg border border-[#DC2626]/40 text-[#DC2626] dark:text-red-400 text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#DC2626]/10 disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>{t.messages.declineOffer}</span>
                            </button>
                          </div>
                        )}

                        {canPayQr && (
                          <button
                            type="button"
                            onClick={() => setQrModalAmount(offer.amountKgs)}
                            className="w-full h-9 rounded-lg bg-[#FACC15] text-[#080D0B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>{t.messages.payAgreedQr}</span>
                          </button>
                        )}

                        <span className="block text-[10px] font-mono tabular-nums text-[#52605A] dark:text-[#9CA3AF]">
                          {formatRelativeDate(msg.createdAt)}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm ${
                        mine
                          ? 'self-end bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B]'
                          : 'self-start bg-[#EBF0ED] dark:bg-[#192420] text-[#0B1310] dark:text-white'
                      }`}
                    >
                      {msg.imageUrl && (
                        <img
                          src={msg.imageUrl}
                          alt="Attachment"
                          className="rounded-lg max-h-56 object-cover mb-2"
                        />
                      )}
                      {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}
                      <span
                        className={`block text-[10px] mt-1 font-mono tabular-nums ${
                          mine ? 'opacity-80 text-right' : 'text-[#52605A] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {formatRelativeDate(msg.createdAt)}
                      </span>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {showOfferBar && (
                <div className="px-3.5 py-2.5 border-t border-[#DDE5E0] dark:border-white/8 bg-[#F6F8F7] dark:bg-[#0B110E] flex flex-wrap items-center gap-2">
                  <Tag className="w-4 h-4 text-[#10B981] shrink-0" />
                  <input
                    type="number"
                    min={1}
                    value={offerInput}
                    onChange={(e) => setOfferInput(e.target.value)}
                    placeholder={t.messages.offerAmountLabel}
                    className="w-36 h-10 px-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 font-mono text-base sm:text-xs focus:outline-none focus:border-[#10B981]"
                  />
                  <button
                    type="button"
                    disabled={sending || !offerInput || Number(offerInput) < 1}
                    onClick={() => sendMessage(draft, null, Number(offerInput))}
                    className="h-10 px-3.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-xs font-semibold disabled:opacity-50"
                  >
                    {t.messages.sendOffer}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOfferBar(false)}
                    className="h-10 px-2.5 text-xs text-[#52605A] dark:text-[#9CA3AF]"
                  >
                    {t.product.cancel}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(draft);
                }}
                className="p-3 sm:p-3.5 border-t border-[#DDE5E0] dark:border-white/8 flex items-center gap-2"
              >
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileRef.current?.click()}
                  aria-label={t.messages.attachImage}
                  className="w-11 h-11 sm:w-10 sm:h-10 rounded-lg border border-[#DDE5E0] dark:border-white/10 flex items-center justify-center text-[#52605A] dark:text-[#9CA3AF] hover:text-[#10B981] shrink-0"
                >
                  <ImagePlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfferInput(
                      String(Math.max(1, Math.round(activeConversation.productPriceKgs * 0.9))),
                    );
                    setShowOfferBar((v) => !v);
                  }}
                  title={t.messages.makeOffer}
                  aria-label={t.messages.makeOffer}
                  className={`w-11 h-11 sm:w-10 sm:h-10 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                    showOfferBar
                      ? 'border-[#10B981] bg-[#059669]/12 text-[#10B981]'
                      : 'border-[#DDE5E0] dark:border-white/10 text-[#52605A] dark:text-[#9CA3AF] hover:text-[#10B981]'
                  }`}
                >
                  <Tag className="w-4 h-4" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImagePick}
                  className="hidden"
                />
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t.messages.placeholder}
                  className="flex-1 min-w-0 h-11 sm:h-10 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm focus:outline-none focus:border-[#10B981]"
                />
                <button
                  type="submit"
                  disabled={sending || (!draft.trim() && !uploadingImage)}
                  className="h-11 sm:h-10 px-4 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.messages.send}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Agreed Offer Payment QR Modal */}
      {qrModalAmount !== null && activeConversation?.productPaymentQrUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setQrModalAmount(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 p-6 flex flex-col items-center text-center gap-4"
          >
            <div className="w-full flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#059669] dark:text-[#10B981]">
                <QrCode className="w-5 h-5" />
                <h3 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
                  {t.product.qrModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrModalAmount(null)}
                aria-label={t.product.cancel}
                className="p-1.5 rounded-lg text-[#52605A] dark:text-[#9CA3AF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#52605A] dark:text-[#9CA3AF]">
              {t.product.qrModalSubtitle}
            </p>

            <div className="p-4 rounded-xl bg-white border border-[#DDE5E0]">
              <img
                src={activeConversation.productPaymentQrUrl}
                alt={t.product.qrModalTitle}
                className="w-52 h-52 object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="w-full pt-3 border-t border-[#DDE5E0] dark:border-white/8 flex items-center justify-between text-sm">
              <span className="text-[#52605A] dark:text-[#9CA3AF]">{t.product.qrAmountLabel}</span>
              <span className="font-mono tabular-nums font-bold text-lg text-[#059669] dark:text-[#10B981]">
                {formatKgs(qrModalAmount)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
