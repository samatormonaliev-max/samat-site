export type Language = 'en' | 'ru' | 'ky';

export type UserRole = 'USER' | 'ADMIN';

export type ProductCondition = 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR';

export type ProductStatus = 'ACTIVE' | 'SOLD' | 'REMOVED';

export type ReportStatus = 'PENDING' | 'RESOLVED' | 'DISMISSED';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string | null;
  city: string;
  university: string | null;
  bio: string | null;
  phone: string | null;
  isStudentVerified: boolean;
  verificationStatus: 'NONE' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  studentIdNote: string | null;
  paymentQrUrl: string | null;
  suspended: boolean;
  createdAt: string;
  ratingAvg: number;
  ratingCount: number;
}

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameRu: string;
  nameKy: string;
  icon: string;
  order: number;
  active: boolean;
  productCount?: number;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  priceKgs: number;
  categorySlug: string;
  condition: ProductCondition;
  city: string;
  locationDetail: string;
  images: string[];
  paymentQrUrl: string | null;
  autoRotate: boolean;
  studentDiscountPercent?: number;
  isUrgent?: boolean;
  isBundle?: boolean;
  svgPlaceholder?: string;
  status: ProductStatus;
  sellerId: string;
  views: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
  seller?: PublicUser;
  category?: Category;
  isFavorite?: boolean;
}

export interface ProductRating {
  id: string;
  productId: string;
  sellerId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerVerified: boolean;
  score: number;
  comment: string;
  createdAt: string;
}

export interface ProductReport {
  id: string;
  productId: string;
  productTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: ReportStatus;
  createdAt: string;
}

export interface PriceOffer {
  amountKgs: number;
  originalPriceKgs: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  imageUrl: string | null;
  offer?: PriceOffer | null;
  readBy: string[];
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  productId: string;
  productTitle: string;
  productPriceKgs: number;
  productImage: string | null;
  productPaymentQrUrl?: string | null;
  buyerId: string;
  sellerId: string;
  otherParticipant: PublicUser;
  lastMessage: Message | null;
  unreadCount: number;
  updatedAt: string;
}

export interface AdminDashboardStats {
  totalUsers: number;
  verifiedStudents: number;
  pendingVerifications: number;
  totalListings: number;
  activeProducts: number;
  soldProducts: number;
  reportedProducts: number;
  recentRegistrations: PublicUser[];
  categoryBreakdown: { slug: string; nameEn: string; count: number }[];
  cityBreakdown: { city: string; count: number }[];
}
