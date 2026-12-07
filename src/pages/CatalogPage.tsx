import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { KG_CITIES } from '../i18n/translations.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import type { Product, ProductCondition } from '../types/marketplace.ts';

export function CatalogPage() {
  const { t, categories, token, getCategoryName } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [condition, setCondition] = useState(searchParams.get('condition') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [includeSold, setIncludeSold] = useState(false);
  const [studentDeals, setStudentDeals] = useState(searchParams.get('studentDeals') === 'true');
  const [urgentOnly, setUrgentOnly] = useState(searchParams.get('urgent') === 'true');
  const [bundleOnly, setBundleOnly] = useState(searchParams.get('bundle') === 'true');

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeAdvancedFilterCount =
    [category, city, condition, minPrice, maxPrice, includeSold].filter(Boolean).length +
    (sort !== 'newest' ? 1 : 0);

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (category) params.set('category', category);
      if (city) params.set('city', city);
      if (condition) params.set('condition', condition);
      if (minPrice.trim()) params.set('minPrice', minPrice.trim());
      if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
      if (sort) params.set('sort', sort);
      if (includeSold) params.set('includeSold', 'true');
      if (studentDeals) params.set('studentDeals', 'true');
      if (urgentOnly) params.set('urgent', 'true');
      if (bundleOnly) params.set('bundle', 'true');

      const data = await apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`, {
        token,
      });
      setProducts(data.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (q.trim()) nextParams.set('q', q.trim());
    if (category) nextParams.set('category', category);
    if (city) nextParams.set('city', city);
    if (condition) nextParams.set('condition', condition);
    if (minPrice.trim()) nextParams.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) nextParams.set('maxPrice', maxPrice.trim());
    if (sort !== 'newest') nextParams.set('sort', sort);
    if (studentDeals) nextParams.set('studentDeals', 'true');
    if (urgentOnly) nextParams.set('urgent', 'true');
    if (bundleOnly) nextParams.set('bundle', 'true');
    setSearchParams(nextParams, { replace: true });
    fetchProducts();
  }, [
    q,
    category,
    city,
    condition,
    minPrice,
    maxPrice,
    sort,
    includeSold,
    studentDeals,
    urgentOnly,
    bundleOnly,
    token,
  ]);

  const resetAll = () => {
    setQ('');
    setCategory('');
    setCity('');
    setCondition('');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setIncludeSold(false);
    setStudentDeals(false);
    setUrgentOnly(false);
    setBundleOnly(false);
  };

  const handleToggleFavorite = async (productId: string) => {
    if (!token) {
      navigate('/login');
      return;
    }
    const res = await apiRequest<{ isFavorite: boolean }>(`/api/favorites/${productId}`, {
      method: 'POST',
      token,
    });
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, isFavorite: res.isFavorite } : p)),
    );
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 sm:gap-4 pb-4 sm:pb-6 border-b border-[#DDE5E0] dark:border-white/8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1310] dark:text-white">
            {t.catalog.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">
            {t.catalog.subtitle}
          </p>
        </div>
        <div className="font-mono tabular-nums text-xs sm:text-sm text-[#52605A] dark:text-[#9CA3AF]">
          {products.length} {t.catalog.resultsCount}
        </div>
      </div>

      {/* Mobile-first Search + Filter Drawer Trigger + Desktop Filter Grid */}
      <div className="pt-4 sm:pt-6 pb-3 flex items-center gap-2 sm:hidden">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#52605A] dark:text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.hero.searchPlaceholder}
            className="w-full h-11 pl-10 pr-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
          />
        </div>
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          className={`h-11 px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
            filtersOpen || activeAdvancedFilterCount > 0
              ? 'border-[#10B981] bg-[#059669]/10 text-[#059669] dark:text-[#10B981]'
              : 'border-[#DDE5E0] dark:border-white/10 bg-white dark:bg-[#111916] text-[#0B1310] dark:text-white'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>{t.catalog.filters}</span>
          {activeAdvancedFilterCount > 0 && (
            <span className="font-mono tabular-nums">({activeAdvancedFilterCount})</span>
          )}
        </button>
      </div>

      {/* Horizontal Quick Filter Strip on Mobile */}
      <div className="sm:hidden pb-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setStudentDeals((v) => !v)}
          className={`h-9 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            studentDeals
              ? 'bg-[#059669] dark:bg-[#10B981] border-[#10B981] text-white dark:text-[#080D0B]'
              : 'bg-white dark:bg-[#111916] border-[#DDE5E0] dark:border-white/10 text-[#52605A] dark:text-[#9CA3AF]'
          }`}
        >
          {t.catalog.studentDeals}
        </button>
        <button
          type="button"
          onClick={() => setUrgentOnly((v) => !v)}
          className={`h-9 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            urgentOnly
              ? 'bg-[#FACC15] border-[#FACC15] text-[#080D0B]'
              : 'bg-white dark:bg-[#111916] border-[#DDE5E0] dark:border-white/10 text-[#52605A] dark:text-[#9CA3AF]'
          }`}
        >
          {t.catalog.urgentOnly}
        </button>
        <button
          type="button"
          onClick={() => setBundleOnly((v) => !v)}
          className={`h-9 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            bundleOnly
              ? 'bg-[#0B1310] dark:bg-white border-[#0B1310] dark:border-white text-white dark:text-[#080D0B]'
              : 'bg-white dark:bg-[#111916] border-[#DDE5E0] dark:border-white/10 text-[#52605A] dark:text-[#9CA3AF]'
          }`}
        >
          {t.catalog.bundlesOnly}
        </button>
        {(q ||
          category ||
          city ||
          condition ||
          minPrice ||
          maxPrice ||
          includeSold ||
          studentDeals ||
          urgentOnly ||
          bundleOnly) && (
          <button
            type="button"
            onClick={resetAll}
            className="h-9 px-3 text-xs font-semibold text-[#059669] dark:text-[#10B981] whitespace-nowrap shrink-0"
          >
            {t.catalog.resetFilters}
          </button>
        )}
      </div>

      {/* Collapsible Filter Panel on Mobile, Always Open on Desktop */}
      <div className={`${filtersOpen ? 'block pb-5 mb-2 border-b border-[#DDE5E0] dark:border-white/8 sm:border-b-0 sm:mb-0' : 'hidden sm:block'}`}>
        <div className="sm:py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="hidden sm:block lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[#52605A] dark:text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.hero.searchPlaceholder}
              className="w-full h-10 pl-10 pr-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-sm text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-11 sm:h-10 px-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
          >
            <option value="">{t.catalog.allCategories}</option>
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {getCategoryName(cat.slug)}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="h-11 sm:h-10 px-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
          >
            <option value="">{t.catalog.allCities}</option>
            {KG_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="h-11 sm:h-10 px-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
          >
            <option value="">{t.catalog.allConditions}</option>
            {(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR'] as ProductCondition[]).map((cond) => (
              <option key={cond} value={cond}>
                {t.conditions[cond]}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-11 sm:h-10 px-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
          >
            <option value="newest">{t.catalog.sortNewest}</option>
            <option value="price_asc">{t.catalog.sortPriceAsc}</option>
            <option value="price_desc">{t.catalog.sortPriceDesc}</option>
          </select>
        </div>

        {/* Price range & secondary controls */}
        <div className="pt-3 sm:pt-0 sm:pb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2 text-xs text-[#52605A] dark:text-[#9CA3AF]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>KGS</span>
            </div>
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder={t.catalog.minPrice}
              className="flex-1 sm:flex-none sm:w-28 h-10 sm:h-9 px-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-xs font-mono tabular-nums text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
            />
            <span className="text-[#52605A] dark:text-[#9CA3AF]">—</span>
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder={t.catalog.maxPrice}
              className="flex-1 sm:flex-none sm:w-28 h-10 sm:h-9 px-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-xs font-mono tabular-nums text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
            />

            <label className="inline-flex items-center gap-2 text-xs text-[#52605A] dark:text-[#9CA3AF] cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={includeSold}
                onChange={(e) => setIncludeSold(e.target.checked)}
                className="w-4 h-4 rounded border-[#DDE5E0] dark:border-white/20 accent-[#10B981]"
              />
              <span>{t.catalog.includeSold}</span>
            </label>

            <div className="hidden sm:flex flex-wrap items-center gap-2 ml-1">
              <button
                type="button"
                onClick={() => setStudentDeals((v) => !v)}
                className={`h-8 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                  studentDeals
                    ? 'bg-[#059669] dark:bg-[#10B981] border-[#10B981] text-white dark:text-[#080D0B]'
                    : 'bg-white dark:bg-[#111916] border-[#DDE5E0] dark:border-white/10 text-[#52605A] dark:text-[#9CA3AF] hover:border-[#10B981]'
                }`}
              >
                {t.catalog.studentDeals}
              </button>
              <button
                type="button"
                onClick={() => setUrgentOnly((v) => !v)}
                className={`h-8 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                  urgentOnly
                    ? 'bg-[#FACC15] border-[#FACC15] text-[#080D0B]'
                    : 'bg-white dark:bg-[#111916] border-[#DDE5E0] dark:border-white/10 text-[#52605A] dark:text-[#9CA3AF] hover:border-[#FACC15]'
                }`}
              >
                {t.catalog.urgentOnly}
              </button>
              <button
                type="button"
                onClick={() => setBundleOnly((v) => !v)}
                className={`h-8 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                  bundleOnly
                    ? 'bg-[#0B1310] dark:bg-white border-[#0B1310] dark:border-white text-white dark:text-[#080D0B]'
                    : 'bg-white dark:bg-[#111916] border-[#DDE5E0] dark:border-white/10 text-[#52605A] dark:text-[#9CA3AF] hover:border-[#10B981]'
                }`}
              >
                {t.catalog.bundlesOnly}
              </button>
            </div>
          </div>

          {(q ||
            category ||
            city ||
            condition ||
            minPrice ||
            maxPrice ||
            includeSold ||
            studentDeals ||
            urgentOnly ||
            bundleOnly) && (
            <button
              type="button"
              onClick={resetAll}
              className="hidden sm:inline-block text-xs font-semibold text-[#059669] dark:text-[#10B981] hover:underline"
            >
              {t.catalog.resetFilters}
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 overflow-hidden animate-pulse"
            >
              <div className="aspect-[4/3] bg-[#EBF0ED] dark:bg-[#192420]" />
              <div className="p-4 space-y-3">
                <div className="h-3 w-1/2 rounded bg-[#EBF0ED] dark:bg-[#192420]" />
                <div className="h-4 w-3/4 rounded bg-[#EBF0ED] dark:bg-[#192420]" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-10 text-center">
          <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mb-4">{error}</p>
          <button
            type="button"
            onClick={fetchProducts}
            className="px-4 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
          >
            {t.common.errorRetry}
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-[#0B1310] dark:text-white">
            {t.catalog.emptyTitle}
          </h2>
          <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1 mb-5">
            {t.catalog.emptyBody}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="px-4 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
          >
            {t.catalog.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
