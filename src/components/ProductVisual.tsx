import { useState } from 'react';
import {
  Armchair,
  Bike,
  BookOpen,
  Cpu,
  Lamp,
  Laptop,
  Package,
  Shirt,
  Smartphone,
  Watch,
} from 'lucide-react';

interface ProductVisualProps {
  src?: string | null;
  alt: string;
  categorySlug: string;
  className?: string;
}

export function CategoryIcon({ slug, className = 'w-5 h-5' }: { slug: string; className?: string }) {
  switch (slug) {
    case 'electronics':
      return <Cpu className={className} />;
    case 'laptops-computers':
      return <Laptop className={className} />;
    case 'phones':
      return <Smartphone className={className} />;
    case 'books-textbooks':
      return <BookOpen className={className} />;
    case 'clothing-shoes':
      return <Shirt className={className} />;
    case 'accessories':
      return <Watch className={className} />;
    case 'sports-fitness':
      return <Bike className={className} />;
    case 'furniture':
      return <Armchair className={className} />;
    case 'household-items':
      return <Lamp className={className} />;
    default:
      return <Package className={className} />;
  }
}

export function ProductVisual({ src, alt, categorySlug, className = '' }: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-[#EBF0ED] dark:bg-[#151F1B] text-[#059669] dark:text-[#10B981] relative overflow-hidden ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 400 300"
        className="absolute inset-0 w-full h-full opacity-20 dark:opacity-15 pointer-events-none"
      >
        <defs>
          <pattern id={`grid-${categorySlug}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill={`url(#grid-${categorySlug})`} />
        <circle cx="200" cy="150" r="84" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>
      <div className="relative z-10 flex flex-col items-center gap-3 p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-white/80 dark:bg-[#0D1411]/90 border border-[#D4DFD9] dark:border-white/10 flex items-center justify-center">
          <CategoryIcon slug={categorySlug} className="w-7 h-7" />
        </div>
        <span className="text-xs font-medium text-[#47554F] dark:text-[#9CA3AF] max-w-[200px] truncate">
          {alt}
        </span>
      </div>
    </div>
  );
}
