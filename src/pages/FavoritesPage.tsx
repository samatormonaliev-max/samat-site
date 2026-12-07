import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import type { Product } from '../types/marketplace.ts';

export function FavoritesPage() {
  const { t, token } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    apiRequest<{ products: Product[] }>('/api/favorites', { token })
      .then((res) => setProducts(res.products))
      .finally(() => setLoading(false));
  }, [token]);

  const handleToggle = async (productId: string) => {
    if (!token) return;
    await apiRequest(`/api/favorites/${productId}`, { method: 'POST', token });
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  if (!token) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
          {t.nav.favorites}
        </h1>
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-2 mb-6">
          Sign in to sync saved items across web and mobile.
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
      <div className="pb-6 border-b border-[#DDE5E0] dark:border-white/8 mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0B1310] dark:text-white">
          {t.nav.favorites}
        </h1>
      </div>

      {loading ? (
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF]">{t.common.loading}</p>
      ) : products.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-12 text-center">
          <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mb-5">
            No saved favorites yet. Tap the heart icon on any listing to bookmark it here.
          </p>
          <Link
            to="/catalog"
            className="px-5 py-2.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
          >
            {t.hero.primaryCta}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onToggleFavorite={handleToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
