import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, ImagePlus, QrCode, RotateCw, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  apiRequest,
  compressImageToDataUrl,
  formatKgs,
  uploadCompressedImage,
} from '../lib/api.ts';
import { KG_CITIES } from '../i18n/translations.ts';
import { RotatingProductStage } from '../components/RotatingProductStage.tsx';
import type { Product, ProductCondition } from '../types/marketplace.ts';

interface UploadItem {
  id: string;
  previewUrl: string;
  uploadedUrl: string | null;
  progress: number;
  error: string | null;
}

export function CreateListingPage() {
  const { t, user, token, categories, getCategoryName } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceKgs, setPriceKgs] = useState('');
  const [categorySlug, setCategorySlug] = useState('electronics');
  const [condition, setCondition] = useState<ProductCondition>('LIKE_NEW');
  const [city, setCity] = useState(user?.city || 'Bishkek');
  const [locationDetail, setLocationDetail] = useState('');
  const [autoRotate, setAutoRotate] = useState(true);
  const [studentDiscountPercent, setStudentDiscountPercent] = useState(0);
  const [isUrgent, setIsUrgent] = useState(false);
  const [isBundle, setIsBundle] = useState(false);
  const [paymentQrUrl, setPaymentQrUrl] = useState<string | null>(user?.paymentQrUrl || null);
  const [qrUploading, setQrUploading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.slug === categorySlug)) {
      setCategorySlug(categories[0].slug);
    }
  }, [categories, categorySlug]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const openCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable in this browser. Please select from gallery.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError('Camera permission denied. You can still upload photos from your gallery.');
    }
  };

  const processBlobAndUpload = async (blob: Blob) => {
    if (!token) return;
    if (uploads.length >= 6) return;
    const itemId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      const compressed = await compressImageToDataUrl(blob, 1920, 0.92);
      setUploads((prev) => [
        ...prev,
        { id: itemId, previewUrl: compressed, uploadedUrl: null, progress: 5, error: null },
      ]);
      const res = await uploadCompressedImage(compressed, token, (pct) => {
        setUploads((prev) =>
          prev.map((u) => (u.id === itemId ? { ...u, progress: pct } : u)),
        );
      });
      setUploads((prev) =>
        prev.map((u) =>
          u.id === itemId ? { ...u, uploadedUrl: res.url, progress: 100 } : u,
        ),
      );
    } catch (err) {
      setUploads((prev) =>
        prev.map((u) =>
          u.id === itemId
            ? { ...u, error: err instanceof Error ? err.message : 'Upload failed', progress: 0 }
            : u,
        ),
      );
    }
  };

  const captureSnapshot = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          processBlobAndUpload(blob);
        }
      },
      'image/jpeg',
      0.9,
    );
    stopCamera();
    if (step === 1) setStep(2);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 6 - uploads.length);
    if (files.length > 0 && step === 1) {
      setStep(2);
    }
    for (const file of files) {
      await processBlobAndUpload(file);
    }
    e.target.value = '';
  };

  const removeUpload = (id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const handleQrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;
    setQrError(null);
    setQrUploading(true);
    try {
      const compressed = await compressImageToDataUrl(file, 900, 0.92);
      const res = await uploadCompressedImage(compressed, token);
      setPaymentQrUrl(res.url);
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Unable to upload QR image');
    } finally {
      setQrUploading(false);
    }
  };

  const handlePublish = async () => {
    if (!token) return;
    setFormError(null);
    const numericPrice = Number(priceKgs);
    if (!title.trim() || title.trim().length < 3) {
      setFormError('Please enter a product title (at least 3 characters).');
      setStep(3);
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setFormError('Please write a description (at least 10 characters).');
      setStep(3);
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 1) {
      setFormError('Please enter a valid price in KGS.');
      setStep(3);
      return;
    }
    if (!locationDetail.trim()) {
      setFormError('Please enter a meetup campus or neighborhood.');
      setStep(3);
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls = uploads
        .map((u) => u.uploadedUrl)
        .filter((url): url is string => Boolean(url));

      const res = await apiRequest<{ product: Product }>('/api/products', {
        method: 'POST',
        token,
        body: {
          title: title.trim(),
          description: description.trim(),
          priceKgs: Math.round(numericPrice),
          categorySlug,
          condition,
          city,
          locationDetail: locationDetail.trim(),
          images: uploadedUrls,
          paymentQrUrl,
          autoRotate,
          studentDiscountPercent,
          isUrgent,
          isBundle,
        },
      });
      navigate(`/products/${res.product.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to publish listing');
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B1310] dark:text-white">
          {t.publish.title}
        </h1>
        <p className="text-sm text-[#52605A] dark:text-[#9CA3AF] mt-2 mb-6">
          {t.publish.signInRequired}
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            to="/login"
            className="px-5 py-2.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
          >
            {t.nav.signIn}
          </Link>
          <Link
            to="/register"
            className="px-5 py-2.5 rounded-lg border border-[#DDE5E0] dark:border-white/12 text-sm font-semibold"
          >
            {t.auth.registerButton}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="pb-4 sm:pb-6 border-b border-[#DDE5E0] dark:border-white/8 mb-5 sm:mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1310] dark:text-white">
          {t.publish.title}
        </h1>
        <p className="text-xs sm:text-sm text-[#52605A] dark:text-[#9CA3AF] mt-1">
          {t.publish.subtitle}
        </p>
      </div>

      {/* 5-Step Progress Navigation */}
      <div className="flex sm:grid sm:grid-cols-5 gap-2 overflow-x-auto no-scrollbar pb-1 mb-6 sm:mb-8">
        {t.publish.steps.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const completed = step > num;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(num)}
              className={`min-w-[92px] sm:min-w-0 min-h-[48px] p-2.5 rounded-lg border text-left transition-colors shrink-0 sm:shrink ${
                active
                  ? 'border-[#10B981] bg-[#059669]/10 text-[#059669] dark:text-[#10B981]'
                  : completed
                  ? 'border-[#DDE5E0] dark:border-white/12 text-[#0B1310] dark:text-white'
                  : 'border-[#DDE5E0] dark:border-white/8 text-[#52605A] dark:text-[#9CA3AF]'
              }`}
            >
              <span className="font-mono text-xs block">{String(num).padStart(2, '0')}</span>
              <span className="text-xs font-semibold whitespace-nowrap sm:truncate block">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {formError && (
        <div className="mb-6 p-3.5 rounded-lg bg-[#DC2626]/10 border border-[#DC2626]/30 text-sm text-[#DC2626] dark:text-red-400">
          {formError}
        </div>
      )}

      {/* Step 1 & 2: Camera Capture + Gallery Compression + Real Upload Progress */}
      {(step === 1 || step === 2) && (
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={openCamera}
              className="p-6 rounded-xl border border-dashed border-[#DDE5E0] dark:border-white/15 hover:border-[#10B981] transition-colors flex flex-col items-center justify-center gap-3 text-center"
            >
              <Camera className="w-7 h-7 text-[#059669] dark:text-[#10B981]" />
              <span className="text-sm font-semibold">{t.publish.takePhoto}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-6 rounded-xl border border-dashed border-[#DDE5E0] dark:border-white/15 hover:border-[#10B981] transition-colors flex flex-col items-center justify-center gap-3 text-center"
            >
              <ImagePlus className="w-7 h-7 text-[#059669] dark:text-[#10B981]" />
              <span className="text-sm font-semibold">{t.publish.chooseGallery}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <p className="text-xs text-[#52605A] dark:text-[#9CA3AF]">{t.publish.uploadHint}</p>

          {cameraError && (
            <p className="text-xs text-[#CA8A04] dark:text-[#FACC15]">{cameraError}</p>
          )}

          {cameraOpen && (
            <div className="rounded-xl overflow-hidden border border-[#DDE5E0] dark:border-white/12 bg-black flex flex-col">
              <video ref={videoRef} autoPlay playsInline className="w-full max-h-80 object-cover" />
              <div className="p-3 bg-[#111916] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#9CA3AF]"
                >
                  {t.publish.closeCamera}
                </button>
                <button
                  type="button"
                  onClick={captureSnapshot}
                  className="px-4 py-2 rounded-lg bg-[#10B981] text-[#080D0B] text-xs font-semibold"
                >
                  {t.publish.capture}
                </button>
              </div>
            </div>
          )}

          {uploads.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {uploads.map((item) => (
                <div
                  key={item.id}
                  className="relative rounded-xl overflow-hidden border border-[#DDE5E0] dark:border-white/10 aspect-[4/3] bg-[#0D1411]"
                >
                  <img src={item.previewUrl} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeUpload(item.id)}
                    aria-label="Remove photo"
                    className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-black/75 text-white flex items-center justify-center hover:bg-[#DC2626]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {item.progress < 100 && !item.error && (
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-black/70">
                      <div className="h-1.5 w-full rounded bg-white/20 overflow-hidden">
                        <div
                          className="h-full bg-[#10B981] transition-all"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {item.uploadedUrl && (
                    <div className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/75 text-[11px] text-[#10B981]">
                      <Upload className="w-3 h-3" />
                      <span>100%</span>
                    </div>
                  )}
                  {item.error && (
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-[#DC2626]/90 text-[11px] text-white">
                      {item.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {step === 2 ? (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-sm font-medium"
              >
                {t.publish.prevStep}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => setStep(step === 1 ? 2 : 3)}
              className="px-5 py-2.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
            >
              {t.publish.nextStep}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Product Details */}
      {step === 3 && (
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 flex flex-col gap-4">
          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
              {t.publish.productTitle}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Lenovo ThinkPad X1 Carbon Gen 10"
              className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
                {t.publish.priceKgs}
              </label>
              <input
                type="number"
                min={1}
                value={priceKgs}
                onChange={(e) => setPriceKgs(e.target.value)}
                placeholder="15000"
                className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
                {t.publish.category}
              </label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full h-11 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {getCategoryName(c.slug)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
                {t.publish.condition}
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ProductCondition)}
                className="w-full h-11 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
              >
                {(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR'] as ProductCondition[]).map((c) => (
                  <option key={c} value={c}>
                    {t.conditions[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
                {t.publish.city}
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-11 px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
              >
                {KG_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
                {t.publish.locationDetail}
              </label>
              <input
                type="text"
                value={locationDetail}
                onChange={(e) => setLocationDetail(e.target.value)}
                placeholder="AUCA / Ala-Too / Center"
                className="w-full h-11 px-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#52605A] dark:text-[#9CA3AF] block mb-1.5">
              {t.publish.description}
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include model, specs, battery/wear details, and meetup preference..."
              className="w-full p-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 text-base sm:text-sm"
            />
          </div>

          {/* 360 Rotating Display & Payment QR Upload */}
          <div className="pt-3 border-t border-[#DDE5E0] dark:border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="p-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRotate}
                onChange={(e) => setAutoRotate(e.target.checked)}
                className="w-4 h-4 accent-[#10B981]"
              />
              <div className="flex items-center gap-2 text-xs font-medium text-[#0B1310] dark:text-white">
                <RotateCw className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" />
                <span>{t.publish.autoRotateLabel}</span>
              </div>
            </label>

            <div className="p-3.5 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1310] dark:text-white">
                  <QrCode className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
                  <span>{t.publish.paymentQrLabel}</span>
                </div>
                {paymentQrUrl && (
                  <button
                    type="button"
                    onClick={() => setPaymentQrUrl(null)}
                    className="text-[11px] font-medium text-[#DC2626] dark:text-red-400 hover:underline"
                  >
                    {t.publish.removeQr}
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#52605A] dark:text-[#9CA3AF]">
                {t.publish.paymentQrHint}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={qrUploading}
                  onClick={() => qrInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-md border border-[#DDE5E0] dark:border-white/12 text-xs font-semibold hover:border-[#10B981] transition-colors"
                >
                  {qrUploading ? t.common.loading : t.publish.uploadQrBtn}
                </button>
                {user?.paymentQrUrl && user.paymentQrUrl !== paymentQrUrl && (
                  <button
                    type="button"
                    onClick={() => setPaymentQrUrl(user.paymentQrUrl)}
                    className="px-3 py-1.5 rounded-md bg-[#059669]/10 text-[#059669] dark:text-[#10B981] text-xs font-semibold"
                  >
                    {t.publish.useProfileQr}
                  </button>
                )}
                <input
                  ref={qrInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleQrFileChange}
                  className="hidden"
                />
              </div>
              {paymentQrUrl && (
                <div className="mt-1 inline-flex items-center gap-2.5">
                  <div className="p-1.5 rounded bg-white border border-[#DDE5E0]">
                    <img src={paymentQrUrl} alt="Payment QR" className="w-12 h-12 object-contain" />
                  </div>
                  <span className="text-[11px] text-[#059669] dark:text-[#10B981] font-medium">
                    QR ready
                  </span>
                </div>
              )}
              {qrError && <p className="text-[11px] text-[#DC2626] dark:text-red-400">{qrError}</p>}
            </div>
          </div>

          {/* Student Deals & Tags */}
          <div className="p-4 rounded-lg bg-[#F6F8F7] dark:bg-[#080D0B] border border-[#DDE5E0] dark:border-white/10 flex flex-col gap-3">
            <span className="text-xs font-semibold text-[#0B1310] dark:text-white">
              {t.publish.dealsSectionTitle}
            </span>
            <div>
              <span className="text-[11px] text-[#52605A] dark:text-[#9CA3AF] block mb-2">
                {t.publish.studentDiscountLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[0, 5, 10, 15, 20, 30].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setStudentDiscountPercent(pct)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                      studentDiscountPercent === pct
                        ? 'bg-[#059669] dark:bg-[#10B981] border-[#10B981] text-white dark:text-[#080D0B]'
                        : 'bg-white dark:bg-[#111916] border-[#DDE5E0] dark:border-white/10 text-[#52605A] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {pct === 0 ? t.publish.noDiscount : `-${pct}%`}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-center gap-2.5 text-xs font-medium text-[#0B1310] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="w-4 h-4 accent-[#FACC15]"
                />
                <span>{t.publish.urgentLabel}</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs font-medium text-[#0B1310] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBundle}
                  onChange={(e) => setIsBundle(e.target.checked)}
                  className="w-4 h-4 accent-[#10B981]"
                />
                <span>{t.publish.bundleLabel}</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-sm font-medium"
            >
              {t.publish.prevStep}
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="px-5 py-2.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold"
            >
              {t.publish.nextStep}
            </button>
          </div>
        </div>
      )}

      {/* Step 4 & 5: Preview & Publish */}
      {(step === 4 || step === 5) && (
        <div className="rounded-xl bg-white dark:bg-[#111916] border border-[#DDE5E0] dark:border-white/8 p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#0B1310] dark:text-white">
              {t.publish.previewTitle}
            </h2>
            <span className="font-mono tabular-nums text-lg font-bold text-[#059669] dark:text-[#10B981]">
              {priceKgs ? formatKgs(Number(priceKgs)) : '0 KGS'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
            <div className="sm:col-span-6">
              <RotatingProductStage
                images={uploads.map((u) => u.previewUrl)}
                title={title || 'Untitled Listing'}
                categorySlug={categorySlug}
                initialAutoRotate={autoRotate}
              />
            </div>
            <div className="sm:col-span-6 flex flex-col gap-2">
              <div className="text-xs text-[#52605A] dark:text-[#9CA3AF]">
                {getCategoryName(categorySlug)} · {t.conditions[condition]} · {city}
              </div>
              <h3 className="text-lg font-semibold text-[#0B1310] dark:text-white">
                {title || 'Untitled Listing'}
              </h3>
              <p className="text-sm text-[#3A4641] dark:text-[#D1D5DB] whitespace-pre-line">
                {description || 'No description provided yet.'}
              </p>
              <div className="text-xs text-[#52605A] dark:text-[#9CA3AF] pt-2">
                {locationDetail || city} · {uploads.filter((u) => u.uploadedUrl).length} photo(s) ready
                {paymentQrUrl ? ' · Payment QR attached' : ''}
                {studentDiscountPercent > 0 ? ` · -${studentDiscountPercent}% ${t.product.studentDiscountBadge}` : ''}
                {isUrgent ? ` · ${t.product.urgentBadge}` : ''}
                {isBundle ? ` · ${t.product.bundleBadge}` : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#DDE5E0] dark:border-white/8">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-4 py-2 rounded-lg border border-[#DDE5E0] dark:border-white/10 text-sm font-medium"
            >
              {t.publish.prevStep}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handlePublish}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? t.publish.publishing : t.publish.publishNow}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
