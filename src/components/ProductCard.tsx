import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Box, Check, Heart, QrCode, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, formatKgs } from '../lib/api.ts';
import type { Product } from '../types/marketplace.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: Product;
  onToggleFavorite?: (productId: string) => void;
  onAdminDeleted?: (productId: string) => void;
}

export function ProductCard({ product, onToggleFavorite, onAdminDeleted }: ProductCardProps) {
  const { t, user, token, getCategoryName } = useApp();
  const [frameIdx, setFrameIdx] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [hidden, setHidden] = useState(false);

  const isOwnerAdmin = Boolean(
    user && user.role === 'ADMIN' && user.email.trim().toLowerCase() === 'samatormonaliev@gmail.com',
  );

  useEffect(() => {
    if (!product.autoRotate || product.images.length <= 1) return;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % product.images.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [product.autoRotate, product.images.length]);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleFavorite?.(product.id);
  };

  const handleAdminDeleteClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!token || !isOwnerAdmin || deleting) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 3500);
      return;
    }
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/products/${product.id}`, {
        method: 'DELETE',
        token,
      });
      setHidden(true);
      onAdminDeleted?.(product.id);
    } finally {
      setDeleting(false);
    }
  };

  if (hidden) return null;

  return (
    <Link
      to={`/products/${product.id}`}
      className="group block rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 overflow-hidden transition-transform duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EBF0ED] dark:bg-[#0D1411]">
        <ProductVisual
          src={product.images[frameIdx] || product.images[0]}
          alt={product.title}
          categorySlug={product.categorySlug}
          className={
            product.autoRotate && product.status !== 'SOLD'
              ? 'animate-turntable-sway group-hover:[animation-play-state:paused]'
              : 'transition-transform duration-300 group-hover:scale-[1.03]'
          }
        />
        {product.status === 'SOLD' && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <span className="text-xs font-semibold tracking-wider uppercase text-white bg-[#080D0B]/90 px-3 py-1 rounded-md border border-white/15">
              {t.product.soldLabel}
            </span>
          </div>
        )}
        {isOwnerAdmin && (
          <button
            type="button"
            disabled={deleting}
            onClick={handleAdminDeleteClick}
            aria-label={t.profile.deleteListing}
            title={confirmDelete ? `${t.profile.deleteListing}?` : t.profile.deleteListing}
            className={`absolute top-3 left-3 h-9 px-2.5 rounded-lg backdrop-blur-sm border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
              confirmDelete
                ? 'bg-[#DC2626] border-[#DC2626] text-white'
                : 'bg-[#080D0B]/80 border-white/15 text-red-400 hover:bg-[#DC2626] hover:text-white hover:border-[#DC2626]'
            }`}
          >
            {confirmDelete ? <Check className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
            {confirmDelete && <span>{t.profile.deleteListing}</span>}
          </button>
        )}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
          {product.autoRotate && (
            <div
              title={t.product.mode3dModel}
              className="h-7 px-2 rounded-md bg-black/75 border border-white/15 flex items-center gap-1 text-[11px] font-semibold text-[#10B981]"
            >
              <Box className="w-3 h-3" />
              <span>3D</span>
            </div>
          )}
          {product.paymentQrUrl && product.status === 'ACTIVE' && (
            <div
              title={t.product.payViaQr}
              className="w-7 h-7 rounded-md bg-black/75 border border-white/15 flex items-center justify-center text-[#FACC15]"
            >
              <QrCode className="w-3.5 h-3.5" />
            </div>
          )}
        </div>
        {onToggleFavorite && (
          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-label={product.isFavorite ? t.product.savedFavorite : t.product.saveFavorite}
            className="absolute top-3 right-3 w-10 h-10 rounded-lg bg-white/90 dark:bg-[#080D0B]/80 backdrop-blur-sm border border-black/10 dark:border-white/10 flex items-center justify-center text-[#0B1310] dark:text-white hover:text-[#10B981] transition-colors"
          >
            <Heart
              className={`w-4 h-4 ${product.isFavorite ? 'fill-[#10B981] text-[#10B981]' : ''}`}
            />
          </button>
        )}
      </div>

      <div className="p-4 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 text-xs text-[#52605A] dark:text-[#9CA3AF] truncate">
          <span className="truncate">{getCategoryName(product.categorySlug)}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{t.conditions[product.condition]}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.city}</span>
        </div>

        <h3 className="text-base font-semibold text-[#0B1310] dark:text-white leading-snug line-clamp-1">
          {product.title}
        </h3>

        {((product.studentDiscountPercent ?? 0) > 0 || product.isUrgent || product.isBundle) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(product.studentDiscountPercent ?? 0) > 0 && (
              <span className="px-2 py-0.5 rounded bg-[#059669]/12 border border-[#059669]/25 text-[11px] font-semibold text-[#059669] dark:text-[#10B981]">
                -{product.studentDiscountPercent}% {t.product.studentDiscountBadge}
              </span>
            )}
            {product.isUrgent && (
              <span className="px-2 py-0.5 rounded bg-[#FACC15]/15 border border-[#FACC15]/30 text-[11px] font-semibold text-[#A16207] dark:text-[#FACC15]">
                {t.product.urgentBadge}
              </span>
            )}
            {product.isBundle && (
              <span className="px-2 py-0.5 rounded bg-[#EBF0ED] dark:bg-white/8 text-[11px] font-medium text-[#3A4641] dark:text-[#D1D5DB]">
                {t.product.bundleBadge}
              </span>
            )}
          </div>
        )}

        <div className="pt-1 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="font-mono tabular-nums text-[15px] font-semibold text-[#059669] dark:text-[#10B981]">
              {(product.studentDiscountPercent ?? 0) > 0
                ? formatKgs(
                    Math.round(product.priceKgs * (1 - (product.studentDiscountPercent ?? 0) / 100)),
                  )
                : formatKgs(product.priceKgs)}
            </span>
            {(product.studentDiscountPercent ?? 0) > 0 && (
              <span className="font-mono tabular-nums text-xs line-through text-[#52605A] dark:text-[#9CA3AF]">
                {formatKgs(product.priceKgs)}
              </span>
            )}
          </div>

          {product.seller && (
            <span className="inline-flex items-center gap-1 text-xs text-[#52605A] dark:text-[#9CA3AF] truncate max-w-[140px]">
              {product.seller.isStudentVerified && (
                <BadgeCheck className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981] shrink-0" />
              )}
              <span className="truncate">{product.seller.name.split(' ')[0]}</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
