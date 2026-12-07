import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { isOwnerAdminEmail } from './auth.ts';
import type {
  Category,
  Message,
  Product,
  ProductRating,
  ProductReport,
  PublicUser,
  UserRole,
} from '../src/types/marketplace.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string | null;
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
  pushTokens: string[];
  createdAt: string;
}

export interface StoredConversation {
  id: string;
  productId: string;
  buyerId: string;
  sellerId: string;
  updatedAt: string;
}

export interface FavoriteRecord {
  userId: string;
  productId: string;
  createdAt: string;
}

export interface MarketplaceDatabase {
  users: StoredUser[];
  categories: Category[];
  products: Product[];
  favorites: FavoriteRecord[];
  conversations: StoredConversation[];
  messages: Message[];
  ratings: ProductRating[];
  reports: ProductReport[];
  adminClaimed: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'marketplace.json');

const SEED_CATEGORIES: Category[] = [
  { id: 'cat-1', slug: 'electronics', nameEn: 'Electronics', nameRu: 'Электроника', nameKy: 'Электроника', icon: 'Cpu', order: 1, active: true },
  { id: 'cat-2', slug: 'laptops-computers', nameEn: 'Laptops and Computers', nameRu: 'Ноутбуки и компьютеры', nameKy: 'Ноутбуктар жана компьютерлер', icon: 'Laptop', order: 2, active: true },
  { id: 'cat-3', slug: 'phones', nameEn: 'Phones', nameRu: 'Телефоны', nameKy: 'Телефондор', icon: 'Smartphone', order: 3, active: true },
  { id: 'cat-4', slug: 'books-textbooks', nameEn: 'Books and Textbooks', nameRu: 'Книги и учебники', nameKy: 'Китептер жана окуу куралдары', icon: 'BookOpen', order: 4, active: true },
  { id: 'cat-5', slug: 'clothing-shoes', nameEn: 'Clothing and Shoes', nameRu: 'Одежда и обувь', nameKy: 'Кийим жана бут кийим', icon: 'Shirt', order: 5, active: true },
  { id: 'cat-6', slug: 'accessories', nameEn: 'Accessories', nameRu: 'Аксессуары', nameKy: 'Аксессуарлар', icon: 'Watch', order: 6, active: true },
  { id: 'cat-7', slug: 'sports-fitness', nameEn: 'Sports and Fitness', nameRu: 'Спорт и фитнес', nameKy: 'Спорт жана фитнес', icon: 'Bike', order: 7, active: true },
  { id: 'cat-8', slug: 'furniture', nameEn: 'Furniture', nameRu: 'Мебель', nameKy: 'Эмерек', icon: 'Armchair', order: 8, active: true },
  { id: 'cat-9', slug: 'household-items', nameEn: 'Household Items', nameRu: 'Товары для дома', nameKy: 'Үй буюмдары', icon: 'Lamp', order: 9, active: true },
  { id: 'cat-10', slug: 'other', nameEn: 'Other', nameRu: 'Другое', nameKy: 'Башка', icon: 'Package', order: 10, active: true },
];

function createInitialDatabase(): MarketplaceDatabase {
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

  const users: StoredUser[] = [
    {
      id: 'usr-aibek',
      name: 'Aibek Toktogulov',
      email: 'aibek.t@auca.kg',
      passwordHash: null,
      role: 'USER',
      avatarUrl: null,
      city: 'Bishkek',
      university: 'AUCA (American University of Central Asia)',
      bio: 'Computer Science senior at AUCA. Selling carefully maintained tech and study gear before graduation.',
      phone: '+996 555 124 890',
      isStudentVerified: true,
      verificationStatus: 'VERIFIED',
      studentIdNote: 'AUCA-CS-2023',
      paymentQrUrl: null,
      suspended: false,
      pushTokens: [],
      createdAt: daysAgo(24),
    },
    {
      id: 'usr-aizada',
      name: 'Aizada Sadykova',
      email: 'aizada.s@manas.edu.kg',
      passwordHash: null,
      role: 'USER',
      avatarUrl: null,
      city: 'Bishkek',
      university: 'Kyrgyz-Turkish Manas University',
      bio: 'Economics & International Relations student in Jal campus.',
      phone: '+996 700 412 309',
      isStudentVerified: true,
      verificationStatus: 'VERIFIED',
      studentIdNote: 'KTMU-EC-2024',
      paymentQrUrl: null,
      suspended: false,
      pushTokens: [],
      createdAt: daysAgo(18),
    },
    {
      id: 'usr-timur',
      name: 'Timur Kasymov',
      email: 'timur.k@kstu.kg',
      passwordHash: null,
      role: 'USER',
      avatarUrl: null,
      city: 'Bishkek',
      university: 'KSTU (Politechnic)',
      bio: 'Software engineering student and cycling enthusiast.',
      phone: '+996 772 889 104',
      isStudentVerified: true,
      verificationStatus: 'VERIFIED',
      studentIdNote: 'KSTU-SE-2024',
      paymentQrUrl: null,
      suspended: false,
      pushTokens: [],
      createdAt: daysAgo(12),
    },
    {
      id: 'usr-meerim',
      name: 'Meerim Bakytova',
      email: 'meerim.b@oshsu.kg',
      passwordHash: null,
      role: 'USER',
      avatarUrl: null,
      city: 'Osh',
      university: 'Osh State University',
      bio: 'Medical faculty student at OshSU. Fast local meetups near central campus.',
      phone: '+996 550 772 615',
      isStudentVerified: false,
      verificationStatus: 'PENDING',
      studentIdNote: 'OshSU ID #88412 pending review',
      paymentQrUrl: null,
      suspended: false,
      pushTokens: [],
      createdAt: daysAgo(4),
    },
  ];

  const products: Product[] = [
    {
      id: 'prd-macbook-m3',
      title: 'MacBook Pro 14" M3 (16GB / 512GB)',
      description: 'Space Black MacBook Pro 14-inch purchased in late 2024. Battery health 97%, original 70W USB-C charger and box included. Used strictly for software development coursework at AUCA. Zero scratches.',
      priceKgs: 118000,
      categorySlug: 'laptops-computers',
      condition: 'LIKE_NEW',
      city: 'Bishkek',
      locationDetail: 'AUCA Campus, Tokombaeva 7/6',
      images: ['/src/assets/images/product_macbook_pro_1796577241760.jpg'],
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      sellerId: 'usr-aibek',
      views: 142,
      ratingAvg: 4.9,
      ratingCount: 2,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prd-iphone-15pro',
      title: 'iPhone 15 Pro 256GB Natural Titanium',
      description: 'Unlocked global version (nano-SIM + eSIM), registered IMEI in Kyrgyzstan. Battery 94%, always worn in protective case with tempered glass. Ideal for campus photography and daily use.',
      priceKgs: 79500,
      categorySlug: 'phones',
      condition: 'LIKE_NEW',
      city: 'Bishkek',
      locationDetail: 'Vefa Center / KSTU Area',
      images: ['/src/assets/images/product_smartphone_flagship_1796577242067.jpg'],
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      sellerId: 'usr-timur',
      views: 98,
      ratingAvg: 5.0,
      ratingCount: 1,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      id: 'prd-cs-textbooks',
      title: 'Algorithms, Urban Theory & Macroeconomics Textbook Set',
      description: 'Three hardcover English-edition university textbooks in crisp condition without highlights or torn pages. Great for AUCA / Ala-Too / Manas freshmen and sophomores.',
      priceKgs: 3200,
      categorySlug: 'books-textbooks',
      condition: 'GOOD',
      city: 'Bishkek',
      locationDetail: 'Manas University, Djal Microdistrict',
      images: ['/src/assets/images/product_textbooks_bundle_1796577242520.jpg'],
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      studentDiscountPercent: 15,
      isBundle: true,
      sellerId: 'usr-aizada',
      views: 64,
      ratingAvg: 4.8,
      ratingCount: 1,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      id: 'prd-anc-headphones',
      title: 'Obsidian Studio ANC Wireless Headphones',
      description: 'Active noise cancelling wireless headphones with 45-hour battery life, multipoint Bluetooth 5.3, and braided USB-C/3.5mm cable. Essential for quiet library study sessions.',
      priceKgs: 12400,
      categorySlug: 'electronics',
      condition: 'NEW',
      city: 'Bishkek',
      locationDetail: 'Ala-Too University, Tunguch',
      images: ['/src/assets/images/product_wireless_headphones_1796577242436.jpg'],
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      sellerId: 'usr-aibek',
      views: 81,
      ratingAvg: 4.7,
      ratingCount: 1,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      id: 'prd-campus-hoodie',
      title: 'Heavyweight Emerald Fleece Hoodie (Size L)',
      description: '460gsm brushed organic cotton pullover hoodie in deep forest emerald. Brand new with tags, comfortable relaxed fit for autumn/winter mornings in Bishkek.',
      priceKgs: 2600,
      categorySlug: 'clothing-shoes',
      condition: 'NEW',
      city: 'Bishkek',
      locationDetail: 'KRSU Main Building, Kievskaya 44',
      images: ['/src/assets/images/product_campus_hoodie_1796577242533.jpg'],
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      studentDiscountPercent: 10,
      sellerId: 'usr-aizada',
      views: 53,
      ratingAvg: 5.0,
      ratingCount: 1,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(4),
    },
    {
      id: 'prd-study-desk',
      title: 'Minimalist Oak & Steel Study Desk (120×60 cm)',
      description: 'Sturdy dorm/apartment study desk with powder-coated matte black steel legs and warm oak laminated top. Easily disassembles to fit in a taxi trunk.',
      priceKgs: 8900,
      categorySlug: 'furniture',
      condition: 'GOOD',
      city: 'Bishkek',
      locationDetail: '7th Microdistrict',
      images: [],
      svgPlaceholder: 'furniture',
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      studentDiscountPercent: 10,
      isUrgent: true,
      sellerId: 'usr-timur',
      views: 47,
      ratingAvg: 4.6,
      ratingCount: 1,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    {
      id: 'prd-commuter-bike',
      title: 'Aluminum Urban Commuter Bike 28" (8-Speed)',
      description: 'Lightweight frame commuter bicycle tuned for city rides. Hydraulic disc brakes, puncture-resistant tires, and rear rack mount.',
      priceKgs: 22500,
      categorySlug: 'sports-fitness',
      condition: 'GOOD',
      city: 'Karakol',
      locationDetail: 'Central Square / KSU',
      images: [],
      svgPlaceholder: 'sports-fitness',
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      sellerId: 'usr-timur',
      views: 39,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: daysAgo(6),
      updatedAt: daysAgo(6),
    },
    {
      id: 'prd-field-watch',
      title: 'Minimalist Mechanical Field Watch 40mm',
      description: 'Sapphire crystal, 100m water resistance, olive nylon strap + leather spare strap. Keeps accurate time.',
      priceKgs: 6400,
      categorySlug: 'accessories',
      condition: 'LIKE_NEW',
      city: 'Osh',
      locationDetail: 'OshSU Main Campus, Lenin St',
      images: [],
      svgPlaceholder: 'accessories',
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      sellerId: 'usr-meerim',
      views: 28,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
    },
    {
      id: 'prd-desk-lamp',
      title: 'Architect LED Desk Lamp with USB-C Port',
      description: 'Stepless dimming from warm 2700K to daylight 5000K. Aluminum clamp arm saves desk space in dorm rooms.',
      priceKgs: 1950,
      categorySlug: 'household-items',
      condition: 'NEW',
      city: 'Bishkek',
      locationDetail: 'Polytechnic / Mira Ave',
      images: [],
      svgPlaceholder: 'household-items',
      status: 'ACTIVE',
      paymentQrUrl: null,
      autoRotate: true,
      sellerId: 'usr-aizada',
      views: 61,
      ratingAvg: 4.9,
      ratingCount: 1,
      createdAt: daysAgo(8),
      updatedAt: daysAgo(8),
    },
    {
      id: 'prd-drawing-tablet',
      title: 'Wacom Intuos S Graphics Tablet + Extra Nibs',
      description: 'Compact pen tablet for architecture, design, and digital note-taking. Sold recently to a fellow engineering freshman.',
      priceKgs: 5800,
      categorySlug: 'other',
      condition: 'LIKE_NEW',
      city: 'Bishkek',
      locationDetail: 'BGU Campus',
      images: [],
      svgPlaceholder: 'other',
      status: 'SOLD',
      paymentQrUrl: null,
      autoRotate: true,
      sellerId: 'usr-aibek',
      views: 112,
      ratingAvg: 5.0,
      ratingCount: 1,
      createdAt: daysAgo(10),
      updatedAt: daysAgo(2),
    },
  ];

  const ratings: ProductRating[] = [
    {
      id: 'rat-1',
      productId: 'prd-macbook-m3',
      sellerId: 'usr-aibek',
      reviewerId: 'usr-aizada',
      reviewerName: 'Aizada Sadykova',
      reviewerVerified: true,
      score: 5,
      comment: 'Inspected the MacBook at AUCA library — battery cycles and screen matched description exactly.',
      createdAt: daysAgo(1),
    },
    {
      id: 'rat-2',
      productId: 'prd-iphone-15pro',
      sellerId: 'usr-timur',
      reviewerId: 'usr-aibek',
      reviewerName: 'Aibek Toktogulov',
      reviewerVerified: true,
      score: 5,
      comment: 'Fast response and clean IMEI verification.',
      createdAt: daysAgo(2),
    },
  ];

  const reports: ProductReport[] = [
    {
      id: 'rep-1',
      productId: 'prd-field-watch',
      productTitle: 'Minimalist Mechanical Field Watch 40mm',
      reporterId: 'usr-aizada',
      reporterName: 'Aizada Sadykova',
      reason: 'Missing original photo',
      details: 'Buyer requested actual close-up photos of the watch dial and strap.',
      status: 'PENDING',
      createdAt: daysAgo(1),
    },
  ];

  return {
    users,
    categories: SEED_CATEGORIES,
    products,
    favorites: [
      { userId: 'usr-aibek', productId: 'prd-cs-textbooks', createdAt: daysAgo(1) },
    ],
    conversations: [],
    messages: [],
    ratings,
    reports,
    adminClaimed: false,
  };
}

let cachedDb: MarketplaceDatabase | null = null;

export function getDb(): MarketplaceDatabase {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDatabase();
    writeDbAtomically(initial);
    cachedDb = initial;
    return cachedDb;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  cachedDb = JSON.parse(raw) as MarketplaceDatabase;
  const ownerUser = cachedDb.users.find((u) => isOwnerAdminEmail(u.email));
  if (ownerUser && (ownerUser.role !== 'ADMIN' || !cachedDb.adminClaimed)) {
    ownerUser.role = 'ADMIN';
    cachedDb.adminClaimed = true;
    writeDbAtomically(cachedDb);
  }
  return cachedDb;
}

function writeDbAtomically(db: MarketplaceDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function mutateDb<T>(mutator: (db: MarketplaceDatabase) => T): T {
  const db = getDb();
  const result = mutator(db);
  writeDbAtomically(db);
  return result;
}

export function toPublicUser(user: StoredUser, db: MarketplaceDatabase): PublicUser {
  const sellerRatings = db.ratings.filter((r) => r.sellerId === user.id);
  const ratingCount = sellerRatings.length;
  const ratingAvg =
    ratingCount > 0
      ? Number((sellerRatings.reduce((acc, r) => acc + r.score, 0) / ratingCount).toFixed(1))
      : 5.0;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    city: user.city,
    university: user.university,
    bio: user.bio,
    phone: user.phone,
    isStudentVerified: user.isStudentVerified,
    verificationStatus: user.verificationStatus,
    studentIdNote: user.studentIdNote,
    paymentQrUrl: user.paymentQrUrl ?? null,
    suspended: user.suspended,
    createdAt: user.createdAt,
    ratingAvg,
    ratingCount,
  };
}

export function enrichProduct(
  product: Product,
  db: MarketplaceDatabase,
  viewerUserId?: string,
): Product {
  const sellerRaw = db.users.find((u) => u.id === product.sellerId);
  const category = db.categories.find((c) => c.slug === product.categorySlug);
  const isFavorite = viewerUserId
    ? db.favorites.some((f) => f.userId === viewerUserId && f.productId === product.id)
    : false;

  return {
    ...product,
    paymentQrUrl: product.paymentQrUrl ?? sellerRaw?.paymentQrUrl ?? null,
    autoRotate: product.autoRotate ?? true,
    studentDiscountPercent: product.studentDiscountPercent ?? 0,
    isUrgent: product.isUrgent ?? false,
    isBundle: product.isBundle ?? false,
    seller: sellerRaw ? toPublicUser(sellerRaw, db) : undefined,
    category,
    isFavorite,
  };
}
