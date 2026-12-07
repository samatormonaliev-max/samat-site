import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Bell, Camera, LogOut, QrCode, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, compressImageToDataUrl, uploadCompressedImage } from '../lib/api.ts';
import { KG_CITIES } from '../i18n/translations.ts';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';
import type { Language, PublicUser } from '../types/marketplace.ts';

export function ProfilePage() {
  const {
    t,
    user,
    token,
    refreshUser,
    logout,
    language,
    setLanguage,
    theme,
    toggleTheme,
  } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [city, setCity] = useState(user?.city || 'Bishkek');
  const [university, setUniversity] = useState(user?.university || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [studentIdNote, setStudentIdNote] = useState(user?.studentIdNote || '');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [qrBusy, setQrBusy] = useState(false);
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  );
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setCity(user.city);
      setUniversity(user.university || '');
      setBio(user.bio || '');
      setPhone(user.phone || '');
      setStudentIdNote(user.studentIdNote || '');
      if (user.email.toLowerCase() === 'samatormonaliev@gmail.com' && user.role !== 'ADMIN') {
        refreshUser().catch(() => {});
      }
    }
  }, [user, refreshUser]);

  if (!token || !user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
          {t.profile.title}
        </h1>
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-2 mb-6">
          Sign in to edit your profile, request student verification, and manage your account.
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await apiRequest<{ user: PublicUser }>('/api/auth/profile', {
        method: 'PATCH',
        token,
        body: {
          name,
          city,
          university: university.trim() || null,
          bio: bio.trim() || null,
          phone: phone.trim() || null,
        },
      });
      await refreshUser();
      setStatusMsg('Profile updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToDataUrl(file, 512, 0.85);
    const uploaded = await uploadCompressedImage(compressed, token);
    await apiRequest('/api/auth/profile', {
      method: 'PATCH',
      token,
      body: { avatarUrl: uploaded.url },
    });
    await refreshUser();
    setStatusMsg('Profile photo updated.');
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setQrBusy(true);
    try {
      const compressed = await compressImageToDataUrl(file, 900, 0.92);
      const uploaded = await uploadCompressedImage(compressed, token);
      await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        token,
        body: { paymentQrUrl: uploaded.url },
      });
      await refreshUser();
      setStatusMsg('Payment QR updated.');
    } finally {
      setQrBusy(false);
    }
  };

  const handleRemoveQr = async () => {
    setQrBusy(true);
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        token,
        body: { paymentQrUrl: null },
      });
      await refreshUser();
      setStatusMsg('Payment QR removed.');
    } finally {
      setQrBusy(false);
    }
  };

  const handleRequestVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!university.trim() || !studentIdNote.trim()) return;
    await apiRequest('/api/auth/verify-student', {
      method: 'POST',
      token,
      body: { university: university.trim(), studentIdNote: studentIdNote.trim() },
    });
    await refreshUser();
    setStatusMsg('Student verification request submitted.');
  };

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      try {
        new Notification('StudentMarket KG', {
          body: t.pwa.notificationsEnabled,
          icon: '/pwa-192x192.png',
        });
      } catch {
        // ignore if unsupported
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DDE5E0] dark:border-white/8 mb-8">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 rounded-full overflow-hidden bg-[#EBF0ED] dark:bg-[#17231E] border border-[#DDE5E0] dark:border-white/10 flex items-center justify-center text-lg font-bold text-[#059669] dark:text-[#10B981]">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              user.name.slice(0, 2).toUpperCase()
            )}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Upload profile photo"
              className="absolute inset-0 bg-black/45 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center text-white"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
                {user.name}
              </h1>
              {user.isStudentVerified && <BadgeCheck className="w-5 h-5 text-[#10B981]" />}
            </div>
            <p className="text-xs text-[#52605A] dark:text-[#9CA3AF]">
              {user.email} · {user.role}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Link
            to="/my-products"
            className="min-h-[40px] inline-flex items-center px-3.5 sm:px-4 py-2 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-xs sm:text-sm font-medium hover:border-[#10B981]"
          >
            {t.profile.myListings}
          </Link>
          {user.role === 'ADMIN' && user.email.toLowerCase() === 'samatormonaliev@gmail.com' && (
            <Link
              to="/admin"
              className="min-h-[40px] inline-flex items-center px-3.5 sm:px-4 py-2 rounded-lg border border-[#10B981] text-xs sm:text-sm font-semibold text-[#059669] dark:text-[#10B981]"
            >
              {t.nav.admin}
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-xs sm:text-sm font-medium text-[#DC2626] dark:text-red-400 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.profile.logOut}</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="mb-6 p-3 rounded-lg bg-[#059669]/10 border border-[#059669]/30 text-sm text-[#059669] dark:text-[#10B981]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 flex flex-col gap-4"
        >
          <h2 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
            {t.profile.editProfile}
          </h2>
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1">
              {t.auth.fullName}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 sm:h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1">
                {t.auth.city}
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
              >
                {KG_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1">
                Phone (+996)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+996 555 000 000"
                className="w-full h-11 sm:h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="self-start px-5 py-2.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
          >
            {saving ? t.common.loading : t.profile.saveChanges}
          </button>
        </form>

        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Student Verification */}
          <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6">
            <h2 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
              {t.profile.verifyStudent}
            </h2>

            {user.isStudentVerified ? (
              <p className="mt-3 text-sm text-[#059669] dark:text-[#10B981] inline-flex items-center gap-2">
                <BadgeCheck className="w-4 h-4" />
                <span>{t.profile.verifiedActive}</span>
              </p>
            ) : user.verificationStatus === 'PENDING' ? (
              <p className="mt-3 text-sm text-[#CA8A04] dark:text-[#FACC15]">
                {t.profile.verificationPending}
              </p>
            ) : (
              <form onSubmit={handleRequestVerification} className="mt-4 flex flex-col gap-3">
                <input
                  type="text"
                  required
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder={t.profile.university}
                  className="w-full h-11 sm:h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
                />
                <input
                  type="text"
                  required
                  value={studentIdNote}
                  onChange={(e) => setStudentIdNote(e.target.value)}
                  placeholder={t.profile.studentIdNote}
                  className="w-full h-11 sm:h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B1310] dark:bg-white text-white dark:text-[#080D0B] text-sm font-semibold"
                >
                  {t.profile.submitVerification}
                </button>
              </form>
            )}
          </div>

          {/* Payment QR Management */}
          <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
              <h2 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
                {t.publish.paymentQrLabel}
              </h2>
            </div>
            <p className="text-xs text-[#52605A] dark:text-[#9CA3AF] leading-relaxed">
              {t.publish.paymentQrHint}
            </p>
            {user.paymentQrUrl && (
              <div className="self-start p-2.5 rounded-lg bg-white border border-[#DDE5E0]">
                <img
                  src={user.paymentQrUrl}
                  alt={t.publish.paymentQrLabel}
                  className="w-32 h-32 object-contain"
                />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={qrBusy}
                onClick={() => qrInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-xs font-semibold"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{qrBusy ? t.common.loading : t.publish.uploadQrBtn}</span>
              </button>
              {user.paymentQrUrl && (
                <button
                  type="button"
                  disabled={qrBusy}
                  onClick={handleRemoveQr}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-xs font-medium text-[#DC2626] dark:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.publish.removeQr}</span>
                </button>
              )}
              <input
                ref={qrInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleQrUpload}
                className="hidden"
              />
            </div>
          </div>

          {/* Account Settings: Language & Theme */}
          <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 flex flex-col gap-4">
            <h2 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
              {t.profile.appearance} & {t.profile.language}
            </h2>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#52605A] dark:text-[#9CA3AF]">
                {t.profile.language}
              </span>
              <div className="inline-flex p-1 rounded-lg bg-[#EBF0ED] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10">
                {(['ky', 'ru', 'en'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium uppercase ${
                      language === lang
                        ? 'bg-white dark:bg-[#1C2823] text-[#0B1310] dark:text-white'
                        : 'text-[#52605A] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-[#52605A] dark:text-[#9CA3AF]">
                {t.profile.appearance}
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-3.5 py-1.5 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-xs font-semibold"
              >
                {theme === 'dark' ? t.profile.darkMode : t.profile.lightMode}
              </button>
            </div>
          </div>

          {/* PWA Install & Chat Notifications */}
          <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
              <h2 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
                {t.pwa.notificationsTitle}
              </h2>
            </div>
            <p className="text-xs text-[#52605A] dark:text-[#9CA3AF] leading-relaxed">
              {t.pwa.notificationsHint}
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <PWAInstallButton variant="full" />
              {notifPerm !== 'unsupported' && (
                notifPerm === 'granted' ? (
                  <div className="h-9 px-3 rounded-lg bg-[#059669]/10 border border-[#059669]/25 text-xs font-semibold text-[#059669] dark:text-[#10B981] flex items-center gap-2">
                    <Bell className="w-3.5 h-3.5" />
                    <span>{t.pwa.notificationsEnabled}</span>
                  </div>
                ) : notifPerm === 'denied' ? (
                  <div className="text-xs text-[#52605A] dark:text-[#9CA3AF]">
                    {t.pwa.notificationsBlocked}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleEnableNotifications}
                    className="w-full h-10 rounded-lg border border-[#DDE5E0] dark:border-white/12 text-xs font-semibold text-[#0B1310] dark:text-white hover:border-[#10B981] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Bell className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                    <span>{t.pwa.enableNotifications}</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
