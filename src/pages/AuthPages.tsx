import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { KG_CITIES } from '../i18n/translations.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import type { Product, ProductRating, PublicUser } from '../types/marketplace.ts';

export function LoginPage() {
  const { t, setSession } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setSession(res.user, res.token);
      navigate('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-7">
        <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
          {t.auth.loginTitle}
        </h1>
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">{t.auth.loginSubtitle}</p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-[#DC2626]/10 border border-[#DC2626]/30 text-sm text-[#DC2626] dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
              {t.auth.password}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="h-11 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {busy ? t.common.loading : t.auth.loginButton}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#DDE5E0] dark:border-white/8 text-center">
          <Link
            to="/register"
            className="text-sm font-medium text-[#059669] dark:text-[#10B981] hover:underline"
          >
            {t.auth.noAccount}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { t, setSession } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Bishkek');
  const [university, setUniversity] = useState('');
  const [studentIdNote, setStudentIdNote] = useState('');
  const [requestStudentVerification, setRequestStudentVerification] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/register', {
        method: 'POST',
        body: {
          name,
          email,
          password,
          city,
          university: university.trim() || null,
          studentIdNote: studentIdNote.trim() || null,
          requestStudentVerification,
        },
      });
      setSession(res.user, res.token);
      navigate('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-7">
        <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
          {t.auth.registerTitle}
        </h1>
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">
          {t.auth.registerSubtitle}
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-[#DC2626]/10 border border-[#DC2626]/30 text-sm text-[#DC2626] dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
              {t.auth.fullName}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@auca.kg or personal email"
              className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
              {t.auth.password}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
              {t.auth.city}
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
            >
              {KG_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#0B1310] dark:text-white cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={requestStudentVerification}
              onChange={(e) => setRequestStudentVerification(e.target.checked)}
              className="accent-[#10B981]"
            />
            <span>{t.auth.studentToggle}</span>
          </label>

          {requestStudentVerification && (
            <div className="space-y-3 pt-1">
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder={t.auth.universityOptional}
                className="w-full h-10 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
              />
              <input
                type="text"
                value={studentIdNote}
                onChange={(e) => setStudentIdNote(e.target.value)}
                placeholder={t.profile.studentIdNote}
                className="w-full h-10 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-11 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {busy ? t.common.loading : t.auth.registerButton}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#DDE5E0] dark:border-white/8 text-center">
          <Link
            to="/login"
            className="text-sm font-medium text-[#059669] dark:text-[#10B981] hover:underline"
          >
            {t.auth.haveAccount}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SellerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { t, token } = useApp();
  const [seller, setSeller] = useState<PublicUser | null>(null);
  const [listings, setListings] = useState<Product[]>([]);
  const [ratings, setRatings] = useState<ProductRating[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<{ seller: PublicUser; listings: Product[]; ratings: ProductRating[] }>(
      `/api/sellers/${id}`,
      { token },
    )
      .then((res) => {
        setSeller(res.seller);
        setListings(res.listings);
        setRatings(res.ratings);
      })
      .finally(() => setLoading(false));
  }, [id, token]);

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 text-sm text-[#52605A] dark:text-[#9CA3AF]">
        {t.common.loading}
      </div>
    );
  }

  if (!seller) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 text-sm text-[#52605A] dark:text-[#9CA3AF]">
        Seller not found.
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
      <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
              {seller.name}
            </h1>
            {seller.isStudentVerified && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] dark:text-[#10B981]">
                <BadgeCheck className="w-4 h-4" />
                <span>{t.product.verifiedStudent}</span>
              </span>
            )}
          </div>
          <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">
            {seller.university || seller.city} · {seller.city} ·{' '}
            <span className="font-mono tabular-nums">
              {seller.ratingAvg} ★ ({ratings.length})
            </span>
          </p>
          {seller.bio && (
            <p className="text-sm text-[#3A4641] dark:text-[#D1D5DB] mt-3 max-w-2xl">
              {seller.bio}
            </p>
          )}
        </div>
      </div>

      <h2 className="font-display text-xl font-bold text-[#0B1310] dark:text-white mb-6">
        Seller Listings ({listings.length})
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {listings.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </div>
  );
}
