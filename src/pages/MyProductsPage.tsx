import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, formatKgs } from '../lib/api.ts';
import { ProductVisual } from '../components/ProductVisual.tsx';
import type { Product } from '../types/marketplace.ts';

export function MyProductsPage() {
  const { t, token, getCategoryName } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const loadMine = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ products: Product[] }>('/api/my-products', { token });
      setProducts(res.products);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMine();
  }, [token]);

  const toggleStatus = async (product: Product) => {
    if (!token) return;
    const nextStatus = product.status === 'ACTIVE' ? 'SOLD' : 'ACTIVE';
    const res = await apiRequest<{ product: Product }>(`/api/products/${product.id}`, {
      method: 'PATCH',
      token,
      body: { status: nextStatus },
    });
    setProducts((prev) => prev.map((p) => (p.id === product.id ? res.product : p)));
  };

  const removeListing = async (id: string) => {
    if (!token) return;
    await apiRequest(`/api/products/${id}`, { method: 'DELETE', token });
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  if (!token) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
          {t.profile.myListings}
        </h1>
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-2 mb-6">
          Sign in to manage your active and sold listings.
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

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DDE5E0] dark:border-white/8 mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0B1310] dark:text-white">
          {t.profile.myListings}
        </h1>
        <Link
          to="/sell"
          className="px-4 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
        >
          {t.nav.sell}
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF]">{t.common.loading}</p>
      ) : products.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-12 text-center">
          <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mb-5">
            You have not published any listings yet.
          </p>
          <Link
            to="/sell"
            className="px-5 py-2.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
          >
            {t.hero.secondaryCta}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-[#DDE5E0] dark:divide-white/8 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 overflow-hidden">
          {products.map((p) => (
            <div
              key={p.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <Link
                  to={`/products/${p.id}`}
                  className="w-20 h-16 rounded-lg overflow-hidden shrink-0 border border-[#DDE5E0] dark:border-white/10"
                >
                  <ProductVisual src={p.images[0]} alt={p.title} categorySlug={p.categorySlug} />
                </Link>
                <div className="min-w-0">
                  <div className="text-xs text-[#52605A] dark:text-[#9CA3AF]">
                    {getCategoryName(p.categorySlug)} · {p.status} ·{' '}
                    <span className="font-mono tabular-nums">{p.views} views</span>
                  </div>
                  <Link
                    to={`/products/${p.id}`}
                    className="text-base font-semibold text-[#0B1310] dark:text-white hover:underline block truncate"
                  >
                    {p.title}
                  </Link>
                  <span className="font-mono tabular-nums text-sm font-semibold text-[#059669] dark:text-[#10B981]">
                    {formatKgs(p.priceKgs)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleStatus(p)}
                  className="px-3.5 py-2 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#10B981]"
                >
                  {p.status === 'ACTIVE' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>{t.profile.markSold}</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-[#FACC15]" />
                      <span>{t.profile.markActive}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => removeListing(p.id)}
                  className="px-3.5 py-2 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-xs font-semibold text-[#DC2626] dark:text-red-400 inline-flex items-center gap-1.5 hover:bg-[#DC2626]/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.profile.deleteListing}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
