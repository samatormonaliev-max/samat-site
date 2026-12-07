import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, formatKgs, formatRelativeDate } from '../lib/api.ts';
import type {
  AdminDashboardStats,
  Category,
  Product,
  ProductReport,
  PublicUser,
} from '../types/marketplace.ts';

type AdminTab = 'overview' | 'users' | 'listings' | 'reports' | 'categories';
const OWNER_ADMIN_EMAIL = 'samatormonaliev@gmail.com';

export function AdminDashboardPage() {
  const { t, user, token, setSession } = useApp();
  const isOwnerAdmin = Boolean(
    user && user.role === 'ADMIN' && user.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL,
  );
  const isNonOwnerSignedIn = Boolean(
    user && user.email.trim().toLowerCase() !== OWNER_ADMIN_EMAIL,
  );

  const [bootstrapStatus, setBootstrapStatus] = useState<{
    needsClaim: boolean;
    hasEnvPasscode: boolean;
    adminClaimed: boolean;
  } | null>(null);
  const [adminEmail, setAdminEmail] = useState(OWNER_ADMIN_EMAIL);
  const [adminName, setAdminName] = useState('Platform Owner');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [listings, setListings] = useState<Product[]>([]);
  const [reports, setReports] = useState<ProductReport[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [newCatEn, setNewCatEn] = useState('');
  const [newCatRu, setNewCatRu] = useState('');
  const [newCatKy, setNewCatKy] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');

  useEffect(() => {
    apiRequest<{ needsClaim: boolean; hasEnvPasscode: boolean; adminClaimed: boolean }>(
      '/api/admin/bootstrap-status',
    ).then(setBootstrapStatus);
  }, []);

  const loadAdminData = async () => {
    if (!token || !isOwnerAdmin) return;
    const [dashRes, usersRes, prodRes, repRes, catRes] = await Promise.all([
      apiRequest<AdminDashboardStats>('/api/admin/dashboard', { token }),
      apiRequest<{ users: PublicUser[] }>('/api/admin/users', { token }),
      apiRequest<{ products: Product[] }>('/api/products?includeSold=true', { token }),
      apiRequest<{ reports: ProductReport[] }>('/api/admin/reports', { token }),
      apiRequest<{ categories: Category[] }>('/api/categories', { token }),
    ]);
    setStats(dashRes);
    setUsers(usersRes.users);
    setListings(prodRes.products);
    setReports(repRes.reports);
    setCategories(catRes.categories);
  };

  useEffect(() => {
    loadAdminData();
  }, [token, isOwnerAdmin]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (adminEmail.trim().toLowerCase() !== OWNER_ADMIN_EMAIL) {
      setAuthError('Admin access is restricted strictly to the platform owner.');
      return;
    }
    try {
      if (bootstrapStatus?.needsClaim || bootstrapStatus?.hasEnvPasscode) {
        const res = await apiRequest<{ user: PublicUser; token: string }>('/api/admin/bootstrap', {
          method: 'POST',
          body: { name: adminName, email: adminEmail, password: adminPassword },
        });
        setSession(res.user, res.token);
      } else {
        const res = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/login', {
          method: 'POST',
          body: { email: adminEmail, password: adminPassword },
        });
        if (
          res.user.role !== 'ADMIN' ||
          res.user.email.trim().toLowerCase() !== OWNER_ADMIN_EMAIL
        ) {
          setAuthError('This account does not have platform owner privileges.');
          return;
        }
        setSession(res.user, res.token);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed');
    }
  };

  const toggleUserVerify = async (target: PublicUser) => {
    if (!token) return;
    const res = await apiRequest<{ user: PublicUser }>(`/api/admin/users/${target.id}`, {
      method: 'PATCH',
      token,
      body: { isStudentVerified: !target.isStudentVerified },
    });
    setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
    loadAdminData();
  };

  const toggleUserSuspend = async (target: PublicUser) => {
    if (!token) return;
    const res = await apiRequest<{ user: PublicUser }>(`/api/admin/users/${target.id}`, {
      method: 'PATCH',
      token,
      body: { suspended: !target.suspended },
    });
    setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
  };

  const removeProduct = async (productId: string) => {
    if (!token) return;
    await apiRequest(`/api/admin/products/${productId}`, { method: 'DELETE', token });
    setListings((prev) => prev.filter((p) => p.id !== productId));
    loadAdminData();
  };

  const resolveReport = async (reportId: string, action: 'DISMISS' | 'REMOVE_PRODUCT') => {
    if (!token) return;
    const res = await apiRequest<{ report: ProductReport }>(`/api/admin/reports/${reportId}`, {
      method: 'PATCH',
      token,
      body: { action },
    });
    setReports((prev) => prev.map((r) => (r.id === reportId ? res.report : r)));
    loadAdminData();
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await apiRequest<{ category: Category }>('/api/admin/categories', {
      method: 'POST',
      token,
      body: { nameEn: newCatEn, nameRu: newCatRu, nameKy: newCatKy, slug: newCatSlug },
    });
    setCategories((prev) => [...prev, res.category]);
    setNewCatEn('');
    setNewCatRu('');
    setNewCatKy('');
    setNewCatSlug('');
  };

  if (isNonOwnerSignedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-7 flex flex-col items-center gap-3">
          <Lock className="w-6 h-6 text-[#DC2626] dark:text-red-400" />
          <h1 className="font-display text-xl font-bold text-[#0B1310] dark:text-white">
            Owner-Only Console
          </h1>
          <p className="text-sm text-[#52605A] dark:text-[#9CA3AF]">
            This administration console is private and accessible exclusively to the StudentMarket KG platform owner.
          </p>
          <Link
            to="/"
            className="mt-2 px-5 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
          >
            {t.common.back}
          </Link>
        </div>
      </div>
    );
  }

  if (!user || !isOwnerAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-7">
          <div className="flex items-center gap-2 text-[#059669] dark:text-[#10B981] mb-2">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Owner Gate</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
            {bootstrapStatus?.needsClaim ? 'Owner Admin Setup' : t.admin.title}
          </h1>
          <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">
            {bootstrapStatus?.needsClaim
              ? `Claim private owner admin access for ${OWNER_ADMIN_EMAIL}.`
              : `Sign in with the owner account (${OWNER_ADMIN_EMAIL}) to manage StudentMarket KG.`}
          </p>

          {authError && (
            <div className="mt-4 p-3 rounded-lg bg-[#DC2626]/10 border border-[#DC2626]/30 text-sm text-[#DC2626] dark:text-red-400">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="mt-5 flex flex-col gap-3.5">
            {bootstrapStatus?.needsClaim && (
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Owner Name"
                className="w-full h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
              />
            )}
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder={OWNER_ADMIN_EMAIL}
              className="w-full h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Owner password"
              className="w-full h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
            />
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
            >
              {bootstrapStatus?.needsClaim ? 'Claim Owner Admin Access' : 'Sign In as Owner'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {(
            [
              ['overview', t.admin.overview],
              ['users', t.admin.users],
              ['listings', t.admin.listings],
              ['reports', t.admin.reports],
              ['categories', t.admin.categories],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-2.5 rounded-lg text-sm font-medium text-left whitespace-nowrap shrink-0 transition-colors ${
                tab === key
                  ? 'bg-[#059669]/12 text-[#059669] dark:text-[#10B981] font-semibold'
                  : 'text-[#52605A] dark:text-[#9CA3AF] hover:text-[#0B1310] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </aside>

        {/* Main Viewport */}
        <div className="lg:col-span-9 flex flex-col gap-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#DDE5E0] dark:border-white/8">
            <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
              {t.admin.title}
            </h1>
            <span className="text-xs font-mono text-[#52605A] dark:text-[#9CA3AF]">
              {user.email}
            </span>
          </div>

          {tab === 'overview' && stats && (
            <div className="flex flex-col gap-8">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  [t.admin.totalUsers, stats.totalUsers],
                  [t.admin.verifiedStudents, stats.verifiedStudents],
                  [t.admin.totalListings, stats.totalListings],
                  [t.admin.activeProducts, stats.activeProducts],
                  [t.admin.soldProducts, stats.soldProducts],
                  [t.admin.reportedProducts, stats.reportedProducts],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="p-4 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8"
                  >
                    <span className="text-xs text-[#52605A] dark:text-[#9CA3AF] block">
                      {label}
                    </span>
                    <span className="font-mono tabular-nums text-2xl font-bold text-[#0B1310] dark:text-white mt-1 block">
                      {val}
                    </span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8">
                  <h2 className="text-sm font-semibold text-[#0B1310] dark:text-white mb-4">
                    Listings by Category
                  </h2>
                  <div className="space-y-2.5">
                    {stats.categoryBreakdown.map((item) => (
                      <div key={item.slug} className="flex items-center justify-between text-xs">
                        <span className="text-[#52605A] dark:text-[#9CA3AF]">{item.nameEn}</span>
                        <span className="font-mono tabular-nums font-semibold">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8">
                  <h2 className="text-sm font-semibold text-[#0B1310] dark:text-white mb-4">
                    Recent Registrations
                  </h2>
                  <div className="space-y-3">
                    {stats.recentRegistrations.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between text-xs border-b border-[#DDE5E0] dark:border-white/6 pb-2 last:border-0"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#0B1310] dark:text-white block truncate">
                            {u.name}
                          </span>
                          <span className="text-[#52605A] dark:text-[#9CA3AF]">
                            {u.city} · {u.university || 'General'}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-[#52605A] dark:text-[#9CA3AF] shrink-0">
                          {formatRelativeDate(u.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DDE5E0] dark:border-white/8 text-xs text-[#52605A] dark:text-[#9CA3AF]">
                  <tr>
                    <th className="p-3.5">User</th>
                    <th className="p-3.5">University / City</th>
                    <th className="p-3.5">Verification</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE5E0] dark:divide-white/8">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3.5">
                        <div className="font-semibold text-[#0B1310] dark:text-white">{u.name}</div>
                        <div className="text-xs text-[#52605A] dark:text-[#9CA3AF]">{u.email}</div>
                      </td>
                      <td className="p-3.5 text-xs text-[#52605A] dark:text-[#9CA3AF]">
                        <div>{u.university || '—'}</div>
                        <div>{u.city}</div>
                      </td>
                      <td className="p-3.5 text-xs">
                        {u.isStudentVerified ? (
                          <span className="inline-flex items-center gap-1 text-[#059669] dark:text-[#10B981] font-semibold">
                            <BadgeCheck className="w-3.5 h-3.5" /> Verified
                          </span>
                        ) : (
                          <span className="text-[#CA8A04] dark:text-[#FACC15]">
                            {u.verificationStatus}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleUserVerify(u)}
                          className="px-2.5 py-1 rounded border border-[#DDE5E0] dark:border-white/10 text-xs font-medium hover:border-[#10B981]"
                        >
                          {u.isStudentVerified ? 'Revoke Badge' : 'Verify Student'}
                        </button>
                        {u.id !== user.id && (
                          <button
                            type="button"
                            onClick={() => toggleUserSuspend(u)}
                            className="px-2.5 py-1 rounded border border-[#DDE5E0] dark:border-white/10 text-xs font-medium text-[#DC2626] dark:text-red-400"
                          >
                            {u.suspended ? 'Unsuspend' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'listings' && (
            <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DDE5E0] dark:border-white/8 text-xs text-[#52605A] dark:text-[#9CA3AF]">
                  <tr>
                    <th className="p-3.5">Listing</th>
                    <th className="p-3.5">Seller</th>
                    <th className="p-3.5 text-right">Price</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE5E0] dark:divide-white/8">
                  {listings.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3.5 font-medium text-[#0B1310] dark:text-white">{p.title}</td>
                      <td className="p-3.5 text-xs text-[#52605A] dark:text-[#9CA3AF]">
                        {p.seller?.name || p.sellerId}
                      </td>
                      <td className="p-3.5 text-right font-mono tabular-nums">
                        {formatKgs(p.priceKgs)}
                      </td>
                      <td className="p-3.5 text-xs">{p.status}</td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => removeProduct(p.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DDE5E0] dark:border-white/10 text-xs text-[#DC2626] dark:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <p className="text-sm text-[#52605A] dark:text-[#9CA3AF]">No reports in queue.</p>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-5 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs text-[#52605A] dark:text-[#9CA3AF]">
                        {rep.status} · Reported by {rep.reporterName} ·{' '}
                        {formatRelativeDate(rep.createdAt)}
                      </div>
                      <h3 className="text-base font-semibold text-[#0B1310] dark:text-white mt-0.5">
                        {rep.productTitle}
                      </h3>
                      <p className="text-sm text-[#3A4641] dark:text-[#D1D5DB] mt-1">
                        {rep.reason} {rep.details ? `— ${rep.details}` : ''}
                      </p>
                    </div>
                    {rep.status === 'PENDING' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => resolveReport(rep.id, 'DISMISS')}
                          className="px-3 py-1.5 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-xs font-medium"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveReport(rep.id, 'REMOVE_PRODUCT')}
                          className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold"
                        >
                          Remove Listing
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'categories' && (
            <div className="flex flex-col gap-6">
              <form
                onSubmit={createCategory}
                className="p-5 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 grid grid-cols-1 sm:grid-cols-5 gap-3"
              >
                <input
                  type="text"
                  required
                  value={newCatSlug}
                  onChange={(e) => setNewCatSlug(e.target.value.toLowerCase())}
                  placeholder="slug (e.g. music)"
                  className="h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-xs"
                />
                <input
                  type="text"
                  required
                  value={newCatEn}
                  onChange={(e) => setNewCatEn(e.target.value)}
                  placeholder="English name"
                  className="h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-xs"
                />
                <input
                  type="text"
                  required
                  value={newCatRu}
                  onChange={(e) => setNewCatRu(e.target.value)}
                  placeholder="Русское название"
                  className="h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-xs"
                />
                <input
                  type="text"
                  required
                  value={newCatKy}
                  onChange={(e) => setNewCatKy(e.target.value)}
                  placeholder="Кыргызча аталышы"
                  className="h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-xs"
                />
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-xs font-semibold"
                >
                  Add Category
                </button>
              </form>

              <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 divide-y divide-[#DDE5E0] dark:divide-white/8">
                {categories.map((cat) => (
                  <div key={cat.id} className="p-4 flex items-center justify-between text-sm">
                    <div>
                      <span className="font-semibold text-[#0B1310] dark:text-white">
                        {cat.nameEn}
                      </span>
                      <span className="text-xs text-[#52605A] dark:text-[#9CA3AF] ml-3">
                        {cat.nameRu} · {cat.nameKy}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#52605A] dark:text-[#9CA3AF]">
                      {cat.slug}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
