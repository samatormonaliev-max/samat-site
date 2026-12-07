import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  QrCode,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, formatKgs, formatRelativeDate } from '../lib/api.ts';
import { RotatingProductStage } from '../components/RotatingProductStage.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import type { Product, ProductRating } from '../types/marketplace.ts';

export function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, user, token, getCategoryName } = useApp();

  const [product, setProduct] = useState<Product | null>(null);
  const [ratings, setRatings] = useState<ProductRating[]>([]);
  const [similar, setSimilar] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewScore, setReviewScore] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading description');
  const [reportDetails, setReportDetails] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerAmount, setOfferAmount] = useState('');
  const [offerNote, setOfferNote] = useState('');
  const [offerSending, setOfferSending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setActiveImage(0);
    apiRequest<{ product: Product; ratings: ProductRating[]; similar: Product[] }>(
      `/api/products/${id}`,
      { token },
    )
      .then((res) => {
        setProduct(res.product);
        setRatings(res.ratings);
        setSimilar(res.similar);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load listing'))
      .finally(() => setLoading(false));
  }, [id, token]);

  const handleToggleFavorite = async () => {
    if (!token || !product) {
      navigate('/login');
      return;
    }
    const res = await apiRequest<{ isFavorite: boolean }>(`/api/favorites/${product.id}`, {
      method: 'POST',
      token,
    });
    setProduct({ ...product, isFavorite: res.isFavorite });
  };

  const handleMessageSeller = async () => {
    if (!token || !product) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiRequest<{ conversation: { id: string } }>('/api/conversations', {
        method: 'POST',
        token,
        body: { productId: product.id },
      });
      navigate(`/messages?conversation=${res.conversation.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot start conversation');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !product) {
      navigate('/login');
      return;
    }
    if (!reviewComment.trim()) return;
    setReviewBusy(true);
    try {
      const res = await apiRequest<{ rating: ProductRating; product: Product }>(
        `/api/products/${product.id}/ratings`,
        {
          method: 'POST',
          token,
          body: { score: reviewScore, comment: reviewComment },
        },
      );
      setRatings((prev) => [res.rating, ...prev]);
      setProduct(res.product);
      setReviewComment('');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !product) {
      navigate('/login');
      return;
    }
    await apiRequest(`/api/products/${product.id}/report`, {
      method: 'POST',
      token,
      body: { reason: reportReason, details: reportDetails },
    });
    setReportStatus('Report submitted to moderation.');
    setShowReportModal(false);
    setReportDetails('');
  };

  const handleOpenOffer = () => {
    if (!token || !product) {
      navigate('/login');
      return;
    }
    const base =
      (product.studentDiscountPercent ?? 0) > 0
        ? Math.round(product.priceKgs * (1 - (product.studentDiscountPercent ?? 0) / 100))
        : product.priceKgs;
    setOfferAmount(String(Math.max(1, Math.round(base * 0.9))));
    setOfferNote('');
    setShowOfferModal(true);
  };

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !product || offerSending) return;
    const numeric = Math.round(Number(offerAmount));
    if (!Number.isFinite(numeric) || numeric < 1) return;
    setOfferSending(true);
    try {
      const convRes = await apiRequest<{ conversation: { id: string } }>('/api/conversations', {
        method: 'POST',
        token,
        body: { productId: product.id },
      });
      await apiRequest(`/api/conversations/${convRes.conversation.id}/messages`, {
        method: 'POST',
        token,
        body: {
          text: offerNote.trim(),
          offerAmountKgs: numeric,
        },
      });
      setShowOfferModal(false);
      navigate(`/messages?conversation=${convRes.conversation.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send price offer');
    } finally {
      setOfferSending(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 animate-pulse">
        <div className="h-6 w-24 rounded bg-[#EBF0ED] dark:bg-[#192420] mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 aspect-[4/3] rounded-xl bg-[#EBF0ED] dark:bg-[#192420]" />
          <div className="lg:col-span-5 h-96 rounded-xl bg-[#EBF0ED] dark:bg-[#192420]" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-base text-[#52605A] dark:text-[#9CA3AF] mb-4">
          {error || 'Listing not found'}
        </p>
        <Link
          to="/catalog"
          className="px-4 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
        >
          {t.common.back}
        </Link>
      </div>
    );
  }

  const isOwner = user?.id === product.sellerId;
  const isOwnerAdmin = Boolean(
    user && user.role === 'ADMIN' && user.email.trim().toLowerCase() === 'samatormonaliev@gmail.com',
  );

  const handleDeleteListing = async () => {
    if (!token || (!isOwner && !isOwnerAdmin) || deleting) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      const endpoint = isOwnerAdmin && !isOwner
        ? `/api/admin/products/${product.id}`
        : `/api/products/${product.id}`;
      await apiRequest(endpoint, { method: 'DELETE', token });
      navigate('/catalog');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete listing');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 lg:py-12 pb-24 lg:pb-12">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 min-h-[40px] text-sm text-[#52605A] dark:text-[#9CA3AF] hover:text-[#0B1310] dark:hover:text-white mb-4 sm:mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.common.back}</span>
      </button>

      {reportStatus && (
        <div className="mb-6 p-3 rounded-lg bg-[#059669]/10 border border-[#059669]/30 text-sm text-[#059669] dark:text-[#10B981]">
          {reportStatus}
        </div>
      )}

      {/* Contiguous Purchase & Contact Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left: Interactive 360° Rotating Product Stage */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <RotatingProductStage
            images={product.images}
            title={product.title}
            categorySlug={product.categorySlug}
            initialAutoRotate={product.autoRotate}
            activeIndex={activeImage}
            onActiveIndexChange={setActiveImage}
          />
          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.images.map((img, i) => (
                <button
                  key={img + i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`w-20 h-16 rounded-lg overflow-hidden border shrink-0 ${
                    activeImage === i
                      ? 'border-[#10B981]'
                      : 'border-[#DDE5E0] dark:border-white/10 opacity-75'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase/Contact Card */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 flex flex-col gap-5">
          <div className="flex items-center gap-2 text-xs text-[#52605A] dark:text-[#9CA3AF]">
            <span>{getCategoryName(product.categorySlug)}</span>
            <span aria-hidden="true">·</span>
            <span>{t.conditions[product.condition]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {product.views} {t.product.views}
            </span>
          </div>

          <div>
            {((product.studentDiscountPercent ?? 0) > 0 || product.isUrgent || product.isBundle) && (
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                {(product.studentDiscountPercent ?? 0) > 0 && (
                  <span className="px-2.5 py-0.5 rounded-md bg-[#059669]/12 border border-[#059669]/30 text-xs font-semibold text-[#059669] dark:text-[#10B981]">
                    -{product.studentDiscountPercent}% {t.product.studentDiscountBadge}
                  </span>
                )}
                {product.isUrgent && (
                  <span className="px-2.5 py-0.5 rounded-md bg-[#FACC15]/15 border border-[#FACC15]/35 text-xs font-semibold text-[#A16207] dark:text-[#FACC15]">
                    {t.product.urgentBadge}
                  </span>
                )}
                {product.isBundle && (
                  <span className="px-2.5 py-0.5 rounded-md bg-[#EBF0ED] dark:bg-white/8 text-xs font-medium text-[#3A4641] dark:text-[#D1D5DB]">
                    {t.product.bundleBadge}
                  </span>
                )}
              </div>
            )}
            <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white leading-snug">
              {product.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <span className="font-mono tabular-nums text-2xl font-bold text-[#059669] dark:text-[#10B981]">
                {(product.studentDiscountPercent ?? 0) > 0
                  ? formatKgs(
                      Math.round(
                        product.priceKgs * (1 - (product.studentDiscountPercent ?? 0) / 100),
                      ),
                    )
                  : formatKgs(product.priceKgs)}
              </span>
              {(product.studentDiscountPercent ?? 0) > 0 && (
                <>
                  <span className="font-mono tabular-nums text-sm line-through text-[#52605A] dark:text-[#9CA3AF]">
                    {formatKgs(product.priceKgs)}
                  </span>
                  <span className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
                    ({t.product.studentPrice})
                  </span>
                </>
              )}
              {product.status === 'SOLD' && (
                <span className="text-sm font-sans font-semibold text-[#FACC15]">
                  ({t.product.soldLabel})
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-[#3A4641] dark:text-[#D1D5DB] leading-relaxed whitespace-pre-line">
            {product.description}
          </p>

          <div className="pt-4 border-t border-[#DDE5E0] dark:border-white/8 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs text-[#52605A] dark:text-[#9CA3AF] block">
                {t.product.city}
              </span>
              <span className="font-medium text-[#0B1310] dark:text-white">{product.city}</span>
            </div>
            <div>
              <span className="text-xs text-[#52605A] dark:text-[#9CA3AF] block">
                {t.product.location}
              </span>
              <span className="font-medium text-[#0B1310] dark:text-white inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span className="truncate">{product.locationDetail}</span>
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-col gap-2.5">
            {product.paymentQrUrl && product.status === 'ACTIVE' && (
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="w-full h-11 rounded-lg bg-[#FACC15] text-[#080D0B] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <QrCode className="w-4 h-4" />
                <span>{t.product.payViaQr}</span>
              </button>
            )}

            {!isOwner && product.status === 'ACTIVE' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleMessageSeller}
                  className="h-11 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{t.product.messageSeller}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenOffer}
                  className="h-11 rounded-lg border border-[#10B981] bg-[#059669]/10 text-[#059669] dark:text-[#10B981] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#059669]/20 transition-colors"
                >
                  <Tag className="w-4 h-4" />
                  <span>{t.messages.makeOffer}</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleToggleFavorite}
                className="h-10 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-sm font-medium flex items-center justify-center gap-2 hover:border-[#10B981] transition-colors"
              >
                <Heart
                  className={`w-4 h-4 ${product.isFavorite ? 'fill-[#10B981] text-[#10B981]' : ''}`}
                />
                <span>{product.isFavorite ? t.product.savedFavorite : t.product.saveFavorite}</span>
              </button>

              <button
                type="button"
                onClick={() => (token ? setShowReportModal(true) : navigate('/login'))}
                className="h-10 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-sm font-medium flex items-center justify-center gap-2 text-[#52605A] dark:text-[#9CA3AF] hover:text-[#0B1310] dark:hover:text-white transition-colors"
              >
                <Flag className="w-4 h-4" />
                <span>{t.product.reportListing}</span>
              </button>
            </div>

            {(isOwnerAdmin || isOwner) && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteListing}
                  className={`flex-1 h-10 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    confirmDelete
                      ? 'bg-[#DC2626] text-white'
                      : 'border border-[#DC2626]/40 text-[#DC2626] dark:text-red-400 hover:bg-[#DC2626]/10'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {deleting
                      ? t.common.loading
                      : confirmDelete
                      ? `${t.profile.deleteListing}?`
                      : t.profile.deleteListing}
                  </span>
                </button>
                {confirmDelete && !deleting && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="h-10 px-3 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-xs font-medium text-[#52605A] dark:text-[#9CA3AF]"
                  >
                    {t.product.cancel}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Seller Summary */}
          {product.seller && (
            <div className="pt-4 border-t border-[#DDE5E0] dark:border-white/8 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-[#0B1310] dark:text-white truncate">
                    {product.seller.name}
                  </span>
                  {product.seller.isStudentVerified && (
                    <BadgeCheck
                      className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0"
                      aria-label={t.product.verifiedStudent}
                    />
                  )}
                </div>
                <p className="text-xs text-[#52605A] dark:text-[#9CA3AF] truncate mt-0.5">
                  {product.seller.university || product.seller.city} ·{' '}
                  <span className="font-mono tabular-nums">{product.seller.ratingAvg} ★</span>
                </p>
              </div>
              <Link
                to={`/sellers/${product.seller.id}`}
                className="text-xs font-semibold text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap shrink-0"
              >
                {t.product.sellerProfile}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Ratings & Reviews */}
      <section className="mt-14 pt-10 border-t border-[#DDE5E0] dark:border-white/8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-[#0B1310] dark:text-white">
            {t.product.reviewsTitle}
          </h2>
          <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1 font-mono tabular-nums">
            {product.ratingAvg > 0 ? `${product.ratingAvg} / 5.0 (${product.ratingCount})` : 'No ratings yet'}
          </p>

          <form onSubmit={handleSubmitReview} className="mt-5 flex flex-col gap-3">
            <label className="text-xs font-semibold text-[#0B1310] dark:text-white">
              {t.product.leaveReview}
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setReviewScore(score)}
                  className="p-1.5 rounded-md hover:bg-[#EBF0ED] dark:hover:bg-[#192420]"
                >
                  <Star
                    className={`w-5 h-5 ${
                      score <= reviewScore
                        ? 'fill-[#FACC15] text-[#FACC15]'
                        : 'text-[#52605A] dark:text-[#9CA3AF]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={t.product.ratingPlaceholder}
              className="w-full p-3 rounded-lg bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
            />
            <button
              type="submit"
              disabled={reviewBusy}
              className="self-start px-4 py-2 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold disabled:opacity-50"
            >
              {t.product.submitReview}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          {ratings.length === 0 ? (
            <p className="text-sm text-[#52605A] dark:text-[#9CA3AF]">
              Be the first student to leave a review on this listing.
            </p>
          ) : (
            ratings.map((rat) => (
              <div
                key={rat.id}
                className="p-4 rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0B1310] dark:text-white">
                    <span>{rat.reviewerName}</span>
                    {rat.reviewerVerified && (
                      <BadgeCheck className="w-3.5 h-3.5 text-[#10B981]" />
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-xs text-[#52605A] dark:text-[#9CA3AF]">
                    {rat.score} ★ · {formatRelativeDate(rat.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-[#3A4641] dark:text-[#D1D5DB] mt-2">{rat.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Similar Listings */}
      {similar.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#DDE5E0] dark:border-white/8">
          <h2 className="font-display text-xl font-bold text-[#0B1310] dark:text-white mb-6">
            {t.product.similarTitle}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similar.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 p-6 flex flex-col gap-4"
          >
            <h3 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
              {t.product.reportTitle}
            </h3>
            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
                {t.product.reportReason}
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
              >
                <option value="Misleading description">Misleading description</option>
                <option value="Prohibited or unsafe item">Prohibited or unsafe item</option>
                <option value="Suspected fraud">Suspected fraud</option>
                <option value="Duplicate spam listing">Duplicate spam listing</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
                {t.product.reportDetails}
              </label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="w-full p-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#52605A] dark:text-[#9CA3AF]"
              >
                {t.product.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-sm font-semibold"
              >
                {t.product.submitReport}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payment QR Modal */}
      {showQrModal && product.paymentQrUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 p-6 flex flex-col items-center text-center gap-4"
          >
            <div className="w-full flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#059669] dark:text-[#10B981]">
                <QrCode className="w-5 h-5" />
                <h3 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
                  {t.product.qrModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                aria-label={t.product.cancel}
                className="p-1.5 rounded-lg text-[#52605A] dark:text-[#9CA3AF] hover:text-[#0B1310] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#52605A] dark:text-[#9CA3AF] leading-relaxed">
              {t.product.qrModalSubtitle}
            </p>

            {/* White high-contrast QR container for mobile camera readability */}
            <div className="p-4 rounded-xl bg-white border border-[#DDE5E0] shadow-sm">
              <img
                src={product.paymentQrUrl}
                alt={t.product.qrModalTitle}
                className="w-56 h-56 object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="w-full pt-3 border-t border-[#DDE5E0] dark:border-white/8 flex items-center justify-between text-sm">
              <span className="text-[#52605A] dark:text-[#9CA3AF]">{t.product.qrAmountLabel}</span>
              <span className="font-mono tabular-nums font-bold text-lg text-[#059669] dark:text-[#10B981]">
                {formatKgs(product.priceKgs)}
              </span>
            </div>

            {product.seller && (
              <div className="w-full text-xs text-[#52605A] dark:text-[#9CA3AF] flex items-center justify-between">
                <span>{product.seller.name}</span>
                {product.seller.phone && <span className="font-mono">{product.seller.phone}</span>}
              </div>
            )}

              {!isOwner && (
              <button
                type="button"
                onClick={() => {
                  setShowQrModal(false);
                  handleMessageSeller();
                }}
                className="w-full h-10 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t.product.messageSeller}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Make Offer Modal */}
      {showOfferModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowOfferModal(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSendOffer}
            className="w-full max-w-sm rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/10 p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#059669] dark:text-[#10B981]">
                <Tag className="w-5 h-5" />
                <h3 className="font-display text-lg font-bold text-[#0B1310] dark:text-white">
                  {t.messages.offerTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                aria-label={t.product.cancel}
                className="p-1.5 rounded-lg text-[#52605A] dark:text-[#9CA3AF] hover:text-[#0B1310] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#52605A] dark:text-[#9CA3AF] leading-relaxed">
              {t.messages.offerSubtitle}
            </p>

            {/* Quick discount chips */}
            <div className="grid grid-cols-3 gap-2">
              {[5, 10, 15].map((pct) => {
                const base =
                  (product.studentDiscountPercent ?? 0) > 0
                    ? Math.round(
                        product.priceKgs * (1 - (product.studentDiscountPercent ?? 0) / 100),
                      )
                    : product.priceKgs;
                const val = Math.max(1, Math.round(base * (1 - pct / 100)));
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setOfferAmount(String(val))}
                    className={`p-2 rounded-lg border text-center transition-colors ${
                      Number(offerAmount) === val
                        ? 'border-[#10B981] bg-[#059669]/12 text-[#059669] dark:text-[#10B981]'
                        : 'border-[#DDE5E0] dark:border-white/10 text-[#0B1310] dark:text-white hover:border-[#10B981]'
                    }`}
                  >
                    <span className="text-[11px] font-semibold block">-{pct}%</span>
                    <span className="font-mono text-xs font-bold block mt-0.5">
                      {formatKgs(val)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
                {t.messages.offerAmountLabel}
              </label>
              <input
                type="number"
                min={1}
                required
                value={offerAmount}
                onChange={(e) => setOfferAmount(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 font-mono text-base font-bold text-[#0B1310] dark:text-white focus:outline-none focus:border-[#10B981]"
              />
            </div>

            <input
              type="text"
              value={offerNote}
              onChange={(e) => setOfferNote(e.target.value)}
              placeholder={t.messages.offerNotePlaceholder}
              className="w-full h-11 sm:h-10 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm focus:outline-none focus:border-[#10B981]"
            />

            <button
              type="submit"
              disabled={offerSending}
              className="w-full h-11 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {offerSending ? t.common.loading : t.messages.sendOffer}
            </button>
          </form>
        </div>
      )}

      {/* Sticky Mobile Bottom Action Dock */}
      {product.status === 'ACTIVE' &&
        !showQrModal &&
        !showOfferModal &&
        !showReportModal && (
          <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#DDE5E0] dark:border-white/10 bg-white/95 dark:bg-[#0B120F]/95 backdrop-blur-md px-3.5 py-2.5 pb-safe">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <span className="font-mono tabular-nums text-base font-bold text-[#059669] dark:text-[#10B981] block truncate">
                  {(product.studentDiscountPercent ?? 0) > 0
                    ? formatKgs(
                        Math.round(
                          product.priceKgs * (1 - (product.studentDiscountPercent ?? 0) / 100),
                        ),
                      )
                    : formatKgs(product.priceKgs)}
                </span>
                {(product.studentDiscountPercent ?? 0) > 0 && (
                  <span className="font-mono tabular-nums text-[11px] line-through text-[#52605A] dark:text-[#9CA3AF] block">
                    {formatKgs(product.priceKgs)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {product.paymentQrUrl && (
                  <button
                    type="button"
                    onClick={() => setShowQrModal(true)}
                    aria-label={t.product.payViaQr}
                    className="h-11 px-3 rounded-lg bg-[#FACC15] text-[#080D0B] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>QR</span>
                  </button>
                )}
                {!isOwner && (
                  <>
                    <button
                      type="button"
                      onClick={handleOpenOffer}
                      aria-label={t.messages.makeOffer}
                      className="h-11 px-3 rounded-lg border border-[#10B981] bg-[#059669]/10 text-[#059669] dark:text-[#10B981] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Tag className="w-4 h-4" />
                      <span>{t.messages.makeOffer}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleMessageSeller}
                      className="h-11 px-4 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span className="max-w-[96px] truncate">{t.product.messageSeller}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
