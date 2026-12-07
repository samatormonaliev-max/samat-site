import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { CategoryIcon } from '../components/ProductVisual.tsx';

export function CategoriesPage() {
  const { t, categories, getCategoryName } = useApp();

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="pb-4 sm:pb-6 border-b border-[#DDE5E0] dark:border-white/8 mb-5 sm:mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1310] dark:text-white">
          {t.home.categoriesTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">
          {t.home.categoriesSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
        {categories.map((cat, idx) => (
          <Link
            key={cat.id}
            to={`/catalog?category=${encodeURIComponent(cat.slug)}`}
            className="group p-4 sm:p-6 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 hover:border-[#10B981] transition-colors flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#EBF0ED] dark:bg-[#17231E] text-[#059669] dark:text-[#10B981] flex items-center justify-center shrink-0">
                <CategoryIcon slug={cat.slug} className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <span className="font-mono text-xs text-[#52605A] dark:text-[#9CA3AF]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2 className="text-base font-semibold text-[#0B1310] dark:text-white truncate">
                  {getCategoryName(cat.slug)}
                </h2>
                <p className="font-mono tabular-nums text-xs text-[#52605A] dark:text-[#9CA3AF] mt-0.5">
                  {cat.productCount ?? 0} active
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#52605A] dark:text-[#9CA3AF] group-hover:text-[#10B981] transition-colors shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}
