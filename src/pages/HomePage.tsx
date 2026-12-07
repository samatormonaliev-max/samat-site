import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Moon, Search, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { CategoryIcon } from '../components/ProductVisual.tsx';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';
import type { Language, Product } from '../types/marketplace.ts';

export function HomePage() {
  const { t, categories, token, language, setLanguage, theme, toggleTheme, getCategoryName } =
    useApp();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeatured = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ products: Product[] }>('/api/products?sort=newest', { token });
      setProducts(data.products.slice(0, 6));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load listings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeatured();
  }, [token]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  };

  const handleToggleFavorite = async (productId: string) => {
    if (!token) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiRequest<{ isFavorite: boolean }>(`/api/favorites/${productId}`, {
        method: 'POST',
        token,
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, isFavorite: res.isFavorite } : p)),
      );
    } catch (err) {
      console.error('Favorite toggle error:', err);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#DDE5E0] dark:border-white/8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-10 lg:py-16">
          {/* Clean utility toolbar below header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 sm:pb-8">
            <p className="text-xs font-medium tracking-wide text-[#52605A] dark:text-[#9CA3AF]">
              {t.hero.eyebrow}
            </p>
            <div className="hidden sm:flex flex-wrap items-center gap-2">
              <PWAInstallButton />
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EBF0ED] dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8">
                {(['ky', 'ru', 'en'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium uppercase transition-colors whitespace-nowrap shrink-0 ${
                      language === lang
                        ? 'bg-white dark:bg-[#1C2823] text-[#0B1310] dark:text-white shadow-xs'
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
                className="px-2.5 py-1.5 rounded-lg bg-[#EBF0ED] dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 text-xs font-medium text-[#0B1310] dark:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{theme === 'dark' ? t.profile.lightMode : t.profile.darkMode}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-5 sm:gap-8">
              <div className="flex flex-col gap-3 sm:gap-5">
                <h1
                  className="font-display font-bold tracking-tight text-[#0B1310] dark:text-white leading-[1.08]"
                  style={{ fontSize: 'clamp(1.85rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  {t.hero.title}
                </h1>
                <p className="text-sm sm:text-lg text-[#52605A] dark:text-[#9CA3AF] leading-relaxed max-w-xl">
                  {t.hero.subtitle}
                </p>
              </div>

              <div className="flex flex-col gap-3.5 sm:gap-4">
                <form onSubmit={handleSearch} className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-[#52605A] dark:text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.hero.searchPlaceholder}
                      className="w-full h-11 pl-10 pr-4 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm text-[#0B1310] dark:text-white placeholder:text-[#52605A] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-11 px-4 sm:px-5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                  >
                    {t.hero.searchBtn}
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
                  <Link
                    to="/catalog"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0B1310] dark:bg-white text-white dark:text-[#080D0B] text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                  >
                    <span>{t.hero.primaryCta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/sell"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg border border-[#DDE5E0] dark:border-white/12 text-sm font-semibold text-[#0B1310] dark:text-white hover:border-[#10B981] transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.hero.secondaryCta}
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative w-full h-full min-h-[200px] sm:min-h-[260px] lg:min-h-[380px] rounded-xl overflow-hidden border border-[#DDE5E0] dark:border-white/10 bg-[#111916]">
                <img
                  src="/src/assets/images/hero_student_marketplace_1796577241236.jpg"
                  alt="Student workspace in Bishkek featuring laptop, textbooks, and headphones"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 sm:bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white/90">
                  <span>AUCA · Manas · KSTU · KRSU · OshSU</span>
                  <span className="font-mono tabular-nums text-[#FACC15]">KGS Marketplace</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Listings */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1310] dark:text-white">
              {t.home.featuredTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">
              {t.home.featuredSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            <Link
              to="/catalog?studentDeals=true"
              className="px-3 py-1.5 rounded-lg bg-[#059669]/10 border border-[#059669]/25 text-xs font-semibold text-[#059669] dark:text-[#10B981] hover:bg-[#059669]/20 transition-colors whitespace-nowrap shrink-0"
            >
              {t.catalog.studentDeals}
            </Link>
            <Link
              to="/catalog?urgent=true"
              className="px-3 py-1.5 rounded-lg bg-[#FACC15]/15 border border-[#FACC15]/30 text-xs font-semibold text-[#A16207] dark:text-[#FACC15] hover:bg-[#FACC15]/25 transition-colors whitespace-nowrap shrink-0"
            >
              {t.catalog.urgentOnly}
            </Link>
            <Link
              to="/catalog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap shrink-0"
            >
              <span>{t.home.viewAll}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EBF0ED] dark:bg-[#192420]" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-1/2 rounded bg-[#EBF0ED] dark:bg-[#192420]" />
                  <div className="h-4 w-3/4 rounded bg-[#EBF0ED] dark:bg-[#192420]" />
                  <div className="h-4 w-1/3 rounded bg-[#EBF0ED] dark:bg-[#192420]" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-8 text-center">
            <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mb-4">{error}</p>
            <button
              type="button"
              onClick={loadFeatured}
              className="px-4 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
            >
              {t.common.errorRetry}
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
      </section>

      {/* Categories Strip */}
      <section className="border-t border-[#DDE5E0] dark:border-white/8 bg-white/60 dark:bg-[#0B110E]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-14">
          <div className="mb-5 sm:mb-8">
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B1310] dark:text-white">
              {t.home.categoriesTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">
              {t.home.categoriesSubtitle}
            </p>
          </div>

          <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 sm:grid sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/catalog?category=${encodeURIComponent(cat.slug)}`}
                className="min-w-[144px] sm:min-w-0 p-3.5 sm:p-4 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 hover:border-[#10B981] transition-colors flex flex-col gap-2.5 sm:gap-3 shrink-0 sm:shrink"
              >
                <div className="w-9 h-9 rounded-lg bg-[#EBF0ED] dark:bg-[#17231E] text-[#059669] dark:text-[#10B981] flex items-center justify-center">
                  <CategoryIcon slug={cat.slug} className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#0B1310] dark:text-white line-clamp-1">
                    {getCategoryName(cat.slug)}
                  </div>
                  <div className="font-mono tabular-nums text-xs text-[#52605A] dark:text-[#9CA3AF] mt-0.5">
                    {cat.productCount ?? 0}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Campus Trust Section */}
      <section className="border-t border-[#DDE5E0] dark:border-white/8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-14">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1310] dark:text-white">
              {t.home.trustTitle}
            </h2>
            <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-2">
              {t.home.trustSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {t.home.trustPoints.map((pt) => (
              <div
                key={pt.title}
                className="pt-4 border-t border-[#DDE5E0] dark:border-white/10 flex flex-col gap-2"
              >
                <h3 className="text-base font-semibold text-[#0B1310] dark:text-white">{pt.title}</h3>
                <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] leading-relaxed">{pt.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
