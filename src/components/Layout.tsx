import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  LayoutGrid,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton.tsx';
import type { Language } from '../types/marketplace.ts';

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, user, unreadMessages, language, setLanguage, theme, toggleTheme, toast, clearToast } =
    useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/catalog', label: t.nav.catalog },
    { to: '/categories', label: t.nav.categories },
    { to: '/favorites', label: t.nav.favorites },
    {
      to: '/messages',
      label: unreadMessages > 0 ? `${t.nav.messages} (${unreadMessages})` : t.nav.messages,
    },
    { to: user ? '/profile' : '/login', label: user ? t.nav.profile : t.nav.signIn },
  ];

  const isOwnerAdmin =
    user?.role === 'ADMIN' && user.email.toLowerCase() === 'samatormonaliev@gmail.com';

  const isActive = (path: string) => location.pathname === path;
  const isProductDetailRoute = location.pathname.startsWith('/products/');

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F7] dark:bg-[#080D0B] text-[#0B1310] dark:text-white">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#DDE5E0] dark:border-white/8 bg-[#F6F8F7]/90 dark:bg-[#080D0B]/90 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <Link
            to="/"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0B1310] dark:text-white whitespace-nowrap shrink-0"
          >
            StudentMarket KG
          </Link>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                  isActive(item.to)
                    ? 'text-[#059669] dark:text-[#10B981] border-[#059669] dark:border-[#10B981]'
                    : 'text-[#52605A] dark:text-[#9CA3AF] border-transparent hover:text-[#0B1310] dark:hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile drawer toggle */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              to="/sell"
              className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {t.nav.sell}
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="md:hidden w-10 h-10 rounded-lg border border-[#DDE5E0] dark:border-white/10 flex items-center justify-center text-[#0B1310] dark:text-white"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-10 h-10 rounded-lg border border-[#DDE5E0] dark:border-white/10 flex items-center justify-center text-[#0B1310] dark:text-white"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#DDE5E0] dark:border-white/8 bg-[#F6F8F7] dark:bg-[#080D0B] px-4 py-4 flex flex-col gap-1.5 max-h-[calc(100dvh-3.5rem)] overflow-y-auto">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`px-3.5 min-h-[44px] flex items-center rounded-lg text-sm font-medium ${
                  isActive(item.to)
                    ? 'bg-[#059669]/10 text-[#059669] dark:text-[#10B981]'
                    : 'text-[#52605A] dark:text-[#9CA3AF]'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/my-products"
              onClick={() => setMobileOpen(false)}
              className="px-3.5 min-h-[44px] flex items-center rounded-lg text-sm font-medium text-[#52605A] dark:text-[#9CA3AF]"
            >
              {t.nav.myListings}
            </Link>
            {isOwnerAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-3.5 min-h-[44px] flex items-center rounded-lg text-sm font-semibold text-[#059669] dark:text-[#10B981]"
              >
                {t.nav.admin}
              </Link>
            )}
            <div className="pt-2 mt-1 border-t border-[#DDE5E0] dark:border-white/8 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF]">
                {t.profile.language}
              </span>
              <div className="inline-flex items-center p-1 rounded-lg bg-[#EBF0ED] dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8">
                {(['ky', 'ru', 'en'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium uppercase transition-colors ${
                      language === lang
                        ? 'bg-white dark:bg-[#1B2722] text-[#0B1310] dark:text-white shadow-xs'
                        : 'text-[#52605A] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
            <div className="pt-2">
              <PWAInstallButton variant="full" />
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-0">{children}</main>

      {/* Mobile Bottom Tab Bar (Thumb-Zone Ergonomics) */}
      {!isProductDetailRoute && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#DDE5E0] dark:border-white/10 bg-white/95 dark:bg-[#0B120F]/95 backdrop-blur-md pb-safe"
        >
          <div className="grid grid-cols-5 items-center h-[60px] px-1">
            <Link
              to="/"
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive('/')
                  ? 'text-[#059669] dark:text-[#10B981]'
                  : 'text-[#52605A] dark:text-[#9CA3AF]'
              }`}
            >
              <Home className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight truncate max-w-[64px]">
                {t.nav.home}
              </span>
            </Link>

            <Link
              to="/catalog"
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive('/catalog') || isActive('/categories')
                  ? 'text-[#059669] dark:text-[#10B981]'
                  : 'text-[#52605A] dark:text-[#9CA3AF]'
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight truncate max-w-[64px]">
                {t.nav.catalog}
              </span>
            </Link>

            <Link
              to="/sell"
              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5"
              aria-label={t.nav.sell}
            >
              <span className="w-10 h-8 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] flex items-center justify-center shadow-sm">
                <Plus className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-semibold tracking-tight text-[#059669] dark:text-[#10B981] truncate max-w-[64px]">
                {t.nav.sell}
              </span>
            </Link>

            <Link
              to="/messages"
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive('/messages')
                  ? 'text-[#059669] dark:text-[#10B981]'
                  : 'text-[#52605A] dark:text-[#9CA3AF]'
              }`}
            >
              <div className="relative">
                <MessageSquare className="w-5 h-5" />
                {unreadMessages > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] font-mono text-[10px] font-bold flex items-center justify-center leading-none">
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium tracking-tight truncate max-w-[64px]">
                {t.nav.messages}
              </span>
            </Link>

            <Link
              to={user ? '/profile' : '/login'}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive('/profile') || isActive('/login') || isActive('/my-products')
                  ? 'text-[#059669] dark:text-[#10B981]'
                  : 'text-[#52605A] dark:text-[#9CA3AF]'
              }`}
            >
              <User className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight truncate max-w-[64px]">
                {user ? t.nav.profile : t.nav.signIn}
              </span>
            </Link>
          </div>
        </nav>
      )}

      {/* Real-time Notification Toast */}
      {toast && (
        <div className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-5 md:bottom-5 z-50 sm:max-w-sm rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/12 p-4 shadow-xl flex items-start justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              clearToast();
              navigate('/messages');
            }}
            className="text-left"
          >
            <p className="text-xs font-semibold text-[#059669] dark:text-[#10B981]">{toast.title}</p>
            <p className="text-sm text-[#0B1310] dark:text-white line-clamp-2 mt-0.5">{toast.body}</p>
          </button>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Dismiss notification"
            className="text-[#52605A] dark:text-[#9CA3AF] hover:text-[#0B1310] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <OfflineIndicator />

      {/* Clean Minimal Footer with Language & Theme Controls */}
      <footer className="border-t border-[#DDE5E0] dark:border-white/8 bg-white dark:bg-[#0B110E] pb-20 md:pb-0">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1.5">
            <span className="font-display font-bold text-base text-[#0B1310] dark:text-white">
              StudentMarket KG
            </span>
            <p className="text-xs text-[#52605A] dark:text-[#9CA3AF]">
              Bishkek · Osh · Karakol · Jalal-Abad · Naryn — Currency: KGS
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-[#52605A] dark:text-[#9CA3AF]">
            <Link to="/catalog" className="hover:text-[#0B1310] dark:hover:text-white transition-colors">
              {t.nav.catalog}
            </Link>
            <Link to="/my-products" className="hover:text-[#0B1310] dark:hover:text-white transition-colors">
              {t.nav.myListings}
            </Link>
            <Link to="/sell" className="hover:text-[#0B1310] dark:hover:text-white transition-colors">
              {t.nav.sell}
            </Link>
            {isOwnerAdmin && (
              <Link to="/admin" className="hover:text-[#0B1310] dark:hover:text-white transition-colors">
                {t.nav.admin}
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PWAInstallButton />
            <div className="inline-flex items-center p-1 rounded-lg bg-[#EBF0ED] dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8">
              {(['ky', 'ru', 'en'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium uppercase transition-colors ${
                    language === lang
                      ? 'bg-white dark:bg-[#1B2722] text-[#0B1310] dark:text-white shadow-xs'
                      : 'text-[#52605A] dark:text-[#9CA3AF] hover:text-[#0B1310] dark:hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="w-9 h-9 rounded-lg bg-[#EBF0ED] dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 flex items-center justify-center text-[#0B1310] dark:text-white hover:border-[#10B981] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
