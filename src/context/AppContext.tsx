import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { apiRequest } from '../lib/api.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Category, Language, Message, PublicUser } from '../types/marketplace.ts';

interface NotificationToast {
  id: string;
  title: string;
  body: string;
  conversationId?: string;
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (typeof TRANSLATIONS)['en'];
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  user: PublicUser | null;
  token: string | null;
  authLoading: boolean;
  setSession: (user: PublicUser, token: string) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
  categories: Category[];
  unreadMessages: number;
  refreshUnread: () => Promise<void>;
  socket: Socket | null;
  toast: NotificationToast | null;
  clearToast: () => void;
  getCategoryName: (slug: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [user, setUser] = useState<PublicUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [toast, setToast] = useState<NotificationToast | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const [socketState, setSocketState] = useState<Socket | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => setCategories(res.categories))
      .catch((err) => console.error('Failed to load categories:', err));
  }, []);

  const refreshUnread = useCallback(async () => {
    if (!token) {
      setUnreadMessages(0);
      return;
    }
    try {
      const data = await apiRequest<{ conversations: { unreadCount: number }[] }>('/api/conversations', {
        token,
      });
      const total = data.conversations.reduce((sum, c) => sum + c.unreadCount, 0);
      setUnreadMessages(total);
    } catch {
      // ignore background error
    }
  }, [token]);

  useEffect(() => {
    if (!token || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocketState(null);
      }
      setUnreadMessages(0);
      return;
    }

    refreshUnread();

    const sock = io({
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = sock;
    setSocketState(sock);

    sock.on('notification:new', (payload: { conversationId: string; message: Message }) => {
      refreshUnread();
      const body = payload.message.offer
        ? `Offer: ${payload.message.offer.amountKgs.toLocaleString('en-US')} KGS${
            payload.message.text ? ` — ${payload.message.text}` : ''
          }`
        : payload.message.text || 'Sent an image attachment';
      setToast({
        id: payload.message.id,
        title: payload.message.offer ? 'New Price Offer' : 'New Message',
        body,
        conversationId: payload.conversationId,
      });
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted' &&
        document.visibilityState !== 'visible'
      ) {
        try {
          new Notification('StudentMarket KG', {
            body,
            icon: '/pwa-192x192.png',
            tag: payload.conversationId,
          });
        } catch {
          // ignore notification error in restricted webviews
        }
      }
    });

    sock.on('conversation:updated', () => {
      refreshUnread();
    });

    return () => {
      sock.disconnect();
      socketRef.current = null;
      setSocketState(null);
    };
  }, [token, user, refreshUnread]);

  const setSession = useCallback((nextUser: PublicUser, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const data = await apiRequest<{ user: PublicUser; token?: string }>('/api/auth/me', { token });
    setUser(data.user);
    if (data.token) {
      setToken(data.token);
    }
  }, [token]);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    setUnreadMessages(0);
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  const getCategoryName = useCallback(
    (slug: string) => {
      const cat = categories.find((c) => c.slug === slug);
      if (!cat) return slug;
      if (language === 'ru') return cat.nameRu;
      if (language === 'ky') return cat.nameKy;
      return cat.nameEn;
    },
    [categories, language],
  );

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language],
        theme,
        toggleTheme,
        user,
        token,
        authLoading,
        setSession,
        refreshUser,
        logout,
        categories,
        unreadMessages,
        refreshUnread,
        socket: socketState,
        toast,
        clearToast,
        getCategoryName,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
