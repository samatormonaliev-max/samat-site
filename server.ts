import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';
import { z } from 'zod';
import {
  authenticateOptional,
  hashPassword,
  isOwnerAdminEmail,
  OWNER_ADMIN_EMAIL,
  requireAdmin,
  requireAuth,
  signToken,
  verifyPassword,
  verifyToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { enrichProduct, getDb, mutateDb, toPublicUser } from './server/store.ts';
import type { ConversationSummary, Message, Product } from './src/types/marketplace.ts';

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Initialize store eagerly on startup
getDb();

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  destroyUpgrade: false,
  cors: {
    origin: true,
    credentials: true,
  },
});

app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication requests, please try again shortly.' },
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Upload rate limit exceeded. Please wait before uploading more images.' },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', apiLimiter);

// Serve uploaded images safely with path confinement
app.get('/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Image not found' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// Validation Schemas
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128),
  city: z.string().trim().min(2).max(60),
  university: z.string().trim().max(120).optional().nullable(),
  studentIdNote: z.string().trim().max(120).optional().nullable(),
  requestStudentVerification: z.boolean().optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

const profilePatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  city: z.string().trim().min(2).max(60).optional(),
  university: z.string().trim().max(120).nullable().optional(),
  bio: z.string().trim().max(400).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  avatarUrl: z.string().trim().max(300).nullable().optional(),
  paymentQrUrl: z.string().trim().max(300).nullable().optional(),
});

const createProductSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  priceKgs: z.number().int().min(1).max(50_000_000),
  categorySlug: z.string().trim().min(2).max(60),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR']),
  city: z.string().trim().min(2).max(60),
  locationDetail: z.string().trim().min(2).max(120),
  images: z.array(z.string().trim().max(300)).max(6).default([]),
  paymentQrUrl: z.string().trim().max(300).nullable().optional(),
  autoRotate: z.boolean().optional().default(true),
  studentDiscountPercent: z.number().int().min(0).max(50).optional().default(0),
  isUrgent: z.boolean().optional().default(false),
  isBundle: z.boolean().optional().default(false),
});

const updateProductSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  priceKgs: z.number().int().min(1).max(50_000_000).optional(),
  categorySlug: z.string().trim().min(2).max(60).optional(),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR']).optional(),
  city: z.string().trim().min(2).max(60).optional(),
  locationDetail: z.string().trim().min(2).max(120).optional(),
  status: z.enum(['ACTIVE', 'SOLD']).optional(),
  images: z.array(z.string().trim().max(300)).max(6).optional(),
  paymentQrUrl: z.string().trim().max(300).nullable().optional(),
  autoRotate: z.boolean().optional(),
  studentDiscountPercent: z.number().int().min(0).max(50).optional(),
  isUrgent: z.boolean().optional(),
  isBundle: z.boolean().optional(),
});

const ratingSchema = z.object({
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().min(2).max(500),
});

const reportSchema = z.object({
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().max(600).default(''),
});

const uploadSchema = z.object({
  dataUrl: z.string().min(20).max(8_000_000),
});

// Helper to detect image magic bytes
function validateImageBuffer(buf: Buffer, declaredMime: string): string | null {
  if (buf.length < 12 || buf.length > 5 * 1024 * 1024) {
    return null;
  }
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp =
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';

  if (declaredMime === 'image/jpeg' && isJpeg) return 'jpg';
  if (declaredMime === 'image/png' && isPng) return 'png';
  if (declaredMime === 'image/webp' && isWebp) return 'webp';
  return null;
}

// --- AUTH ROUTES ---
app.post('/api/auth/register', authLimiter, (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    return;
  }
  const data = parsed.data;
  const emailLower = data.email.toLowerCase();

  try {
    const result = mutateDb((db) => {
      if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
        return { error: 'An account with this email already exists' as const };
      }
      const isEduKg = emailLower.endsWith('.kg') && (emailLower.includes('edu') || emailLower.includes('auca') || emailLower.includes('manas') || emailLower.includes('kstu'));
      const wantsVerify = Boolean(data.requestStudentVerification && (data.university || data.studentIdNote));
      const isOwner = isOwnerAdminEmail(emailLower);
      const newUser = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        name: data.name,
        email: emailLower,
        passwordHash: hashPassword(data.password),
        role: isOwner ? ('ADMIN' as const) : ('USER' as const),
        avatarUrl: null,
        city: data.city,
        university: data.university || null,
        bio: null,
        phone: null,
        isStudentVerified: isEduKg && wantsVerify,
        verificationStatus: isEduKg && wantsVerify ? ('VERIFIED' as const) : wantsVerify ? ('PENDING' as const) : ('NONE' as const),
        studentIdNote: data.studentIdNote || null,
        paymentQrUrl: null,
        suspended: false,
        pushTokens: [],
        createdAt: new Date().toISOString(),
      };
      db.users.push(newUser);
      if (isOwner) {
        db.adminClaimed = true;
      }
      const token = signToken({ sub: newUser.id, role: newUser.role, email: newUser.email });
      return { user: toPublicUser(newUser, db), token };
    });

    if ('error' in result) {
      res.status(409).json({ error: result.error });
      return;
    }
    res.status(201).json(result);
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Unable to create account' });
  }
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required' });
    return;
  }
  const emailLower = parsed.data.email.toLowerCase();
  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === emailLower);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  if (user.suspended) {
    res.status(403).json({ error: 'This account has been suspended by moderation' });
    return;
  }
  if (isOwnerAdminEmail(user.email) && user.role !== 'ADMIN') {
    mutateDb((draft) => {
      const target = draft.users.find((u) => u.id === user.id);
      if (target) target.role = 'ADMIN';
      draft.adminClaimed = true;
    });
  }
  const latestDb = getDb();
  const latestUser = latestDb.users.find((u) => u.id === user.id) || user;
  const token = signToken({ sub: latestUser.id, role: latestUser.role, email: latestUser.email });
  res.json({ user: toPublicUser(latestUser, latestDb), token });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (isOwnerAdminEmail(user.email) && user.role !== 'ADMIN') {
    mutateDb((draft) => {
      const target = draft.users.find((u) => u.id === user.id);
      if (target) target.role = 'ADMIN';
      draft.adminClaimed = true;
    });
  }
  const latestDb = getDb();
  const latestUser = latestDb.users.find((u) => u.id === user.id) || user;
  const token = signToken({ sub: latestUser.id, role: latestUser.role, email: latestUser.email });
  res.json({ user: toPublicUser(latestUser, latestDb), token });
});

app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = profilePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update' });
    return;
  }
  const updated = mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) return null;
    if (parsed.data.name !== undefined) user.name = parsed.data.name;
    if (parsed.data.city !== undefined) user.city = parsed.data.city;
    if (parsed.data.university !== undefined) user.university = parsed.data.university;
    if (parsed.data.bio !== undefined) user.bio = parsed.data.bio;
    if (parsed.data.phone !== undefined) user.phone = parsed.data.phone;
    if (parsed.data.avatarUrl !== undefined) user.avatarUrl = parsed.data.avatarUrl;
    if (parsed.data.paymentQrUrl !== undefined) user.paymentQrUrl = parsed.data.paymentQrUrl;
    return toPublicUser(user, db);
  });
  if (!updated) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: updated });
});

app.post('/api/auth/verify-student', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    university: z.string().trim().min(2).max(120),
    studentIdNote: z.string().trim().min(2).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'University and student ID details are required' });
    return;
  }
  const updated = mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) return null;
    user.university = parsed.data.university;
    user.studentIdNote = parsed.data.studentIdNote;
    user.verificationStatus = 'PENDING';
    return toPublicUser(user, db);
  });
  if (!updated) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: updated });
});

app.post('/api/auth/push-token', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({ token: z.string().trim().min(5).max(300) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid push token' });
    return;
  }
  mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (user && !user.pushTokens.includes(parsed.data.token)) {
      user.pushTokens.push(parsed.data.token);
    }
  });
  res.json({ ok: true });
});

// --- ADMIN BOOTSTRAP & GOVERNANCE ---
app.get('/api/admin/bootstrap-status', (_req, res) => {
  const db = getDb();
  const hasEnvPasscode = Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0);
  const hasExistingAdmin = db.users.some((u) => u.role === 'ADMIN' && u.passwordHash !== null);
  res.json({
    needsClaim: !hasEnvPasscode && !db.adminClaimed && !hasExistingAdmin,
    hasEnvPasscode,
    adminClaimed: db.adminClaimed || hasExistingAdmin,
  });
});

app.post('/api/admin/bootstrap', authLimiter, (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80).default('Platform Admin'),
    email: z.string().trim().email().max(120),
    password: z.string().min(6).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Valid admin credentials required' });
    return;
  }

  const envPasscode = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
  const emailLower = parsed.data.email.toLowerCase();

  if (!isOwnerAdminEmail(emailLower)) {
    res.status(403).json({ error: `Administrator access is restricted exclusively to ${OWNER_ADMIN_EMAIL}` });
    return;
  }

  if (envPasscode) {
    if (parsed.data.password !== envPasscode) {
      res.status(403).json({ error: 'Invalid administrator passcode' });
      return;
    }
    const result = mutateDb((db) => {
      let admin = db.users.find((u) => u.email.toLowerCase() === emailLower);
      if (!admin) {
        admin = {
          id: `usr-admin-${crypto.randomUUID().slice(0, 6)}`,
          name: parsed.data.name,
          email: emailLower,
          passwordHash: hashPassword(parsed.data.password),
          role: 'ADMIN',
          avatarUrl: null,
          city: 'Bishkek',
          university: 'StudentMarket KG Administration',
          bio: 'Platform moderator and student verification administrator.',
          phone: null,
          isStudentVerified: true,
          verificationStatus: 'VERIFIED',
          studentIdNote: 'ADMIN',
          paymentQrUrl: null,
          suspended: false,
          pushTokens: [],
          createdAt: new Date().toISOString(),
        };
        db.users.push(admin);
      } else {
        admin.role = 'ADMIN';
        admin.passwordHash = hashPassword(parsed.data.password);
      }
      db.adminClaimed = true;
      const token = signToken({ sub: admin.id, role: admin.role, email: admin.email });
      return { user: toPublicUser(admin, db), token };
    });
    res.json(result);
    return;
  }

  const outcome = mutateDb((db) => {
    const hasExistingAdmin = db.users.some((u) => u.role === 'ADMIN' && u.passwordHash !== null);
    if (db.adminClaimed || hasExistingAdmin) {
      return { locked: true as const };
    }
    let admin = db.users.find((u) => u.email.toLowerCase() === emailLower);
    if (!admin) {
      admin = {
        id: `usr-admin-${crypto.randomUUID().slice(0, 6)}`,
        name: parsed.data.name,
        email: emailLower,
        passwordHash: hashPassword(parsed.data.password),
        role: 'ADMIN',
        avatarUrl: null,
        city: 'Bishkek',
        university: 'StudentMarket KG Administration',
        bio: 'Platform moderator and student verification administrator.',
        phone: null,
        isStudentVerified: true,
        verificationStatus: 'VERIFIED',
        studentIdNote: 'ADMIN',
        paymentQrUrl: null,
        suspended: false,
        pushTokens: [],
        createdAt: new Date().toISOString(),
      };
      db.users.push(admin);
    } else {
      admin.role = 'ADMIN';
      admin.passwordHash = hashPassword(parsed.data.password);
    }
    db.adminClaimed = true;
    const token = signToken({ sub: admin.id, role: admin.role, email: admin.email });
    return { locked: false as const, user: toPublicUser(admin, db), token };
  });

  if (outcome.locked) {
    res.status(403).json({ error: 'Administrator account is already claimed. Please sign in.' });
    return;
  }
  res.status(201).json({ user: outcome.user, token: outcome.token });
});

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const db = getDb();
  const activeProducts = db.products.filter((p) => p.status === 'ACTIVE');
  const soldProducts = db.products.filter((p) => p.status === 'SOLD');
  const pendingReports = db.reports.filter((r) => r.status === 'PENDING');

  const categoryBreakdown = db.categories.map((cat) => ({
    slug: cat.slug,
    nameEn: cat.nameEn,
    count: db.products.filter((p) => p.categorySlug === cat.slug && p.status !== 'REMOVED').length,
  }));

  const cityMap = new Map<string, number>();
  for (const p of db.products) {
    if (p.status !== 'REMOVED') {
      cityMap.set(p.city, (cityMap.get(p.city) || 0) + 1);
    }
  }
  const cityBreakdown = Array.from(cityMap.entries())
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count);

  const recentRegistrations = [...db.users]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8)
    .map((u) => toPublicUser(u, db));

  res.json({
    totalUsers: db.users.length,
    verifiedStudents: db.users.filter((u) => u.isStudentVerified).length,
    pendingVerifications: db.users.filter((u) => u.verificationStatus === 'PENDING').length,
    totalListings: db.products.filter((p) => p.status !== 'REMOVED').length,
    activeProducts: activeProducts.length,
    soldProducts: soldProducts.length,
    reportedProducts: pendingReports.length,
    recentRegistrations,
    categoryBreakdown,
    cityBreakdown,
  });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const db = getDb();
  res.json({ users: db.users.map((u) => toPublicUser(u, db)) });
});

app.patch('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    isStudentVerified: z.boolean().optional(),
    verificationStatus: z.enum(['NONE', 'PENDING', 'VERIFIED', 'REJECTED']).optional(),
    role: z.enum(['USER', 'ADMIN']).optional(),
    suspended: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid user update payload' });
    return;
  }
  const updated = mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return null;
    if (parsed.data.isStudentVerified !== undefined) {
      user.isStudentVerified = parsed.data.isStudentVerified;
      user.verificationStatus = parsed.data.isStudentVerified ? 'VERIFIED' : 'REJECTED';
    }
    if (parsed.data.verificationStatus !== undefined) {
      user.verificationStatus = parsed.data.verificationStatus;
      user.isStudentVerified = parsed.data.verificationStatus === 'VERIFIED';
    }
    if (parsed.data.role !== undefined && user.id !== req.auth?.sub && isOwnerAdminEmail(user.email)) {
      user.role = parsed.data.role;
    }
    if (parsed.data.suspended !== undefined && user.id !== req.auth?.sub) {
      user.suspended = parsed.data.suspended;
    }
    return toPublicUser(user, db);
  });
  if (!updated) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: updated });
});

app.get('/api/admin/reports', requireAdmin, (_req, res) => {
  const db = getDb();
  const reports = [...db.reports].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  res.json({ reports });
});

app.patch('/api/admin/reports/:id', requireAdmin, (req, res) => {
  const schema = z.object({
    action: z.enum(['DISMISS', 'REMOVE_PRODUCT']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid moderation action' });
    return;
  }
  const result = mutateDb((db) => {
    const report = db.reports.find((r) => r.id === req.params.id);
    if (!report) return null;
    if (parsed.data.action === 'REMOVE_PRODUCT') {
      const product = db.products.find((p) => p.id === report.productId);
      if (product) product.status = 'REMOVED';
      report.status = 'RESOLVED';
    } else {
      report.status = 'DISMISSED';
    }
    return report;
  });
  if (!result) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }
  res.json({ report: result });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const schema = z.object({
    nameEn: z.string().trim().min(2).max(60),
    nameRu: z.string().trim().min(2).max(60),
    nameKy: z.string().trim().min(2).max(60),
    slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
    icon: z.string().trim().min(2).max(40).default('Package'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category data' });
    return;
  }
  const outcome = mutateDb((db) => {
    if (db.categories.some((c) => c.slug === parsed.data.slug)) {
      return { conflict: true as const };
    }
    const category = {
      id: `cat-${crypto.randomUUID().slice(0, 6)}`,
      slug: parsed.data.slug,
      nameEn: parsed.data.nameEn,
      nameRu: parsed.data.nameRu,
      nameKy: parsed.data.nameKy,
      icon: parsed.data.icon,
      order: db.categories.length + 1,
      active: true,
    };
    db.categories.push(category);
    return { conflict: false as const, category };
  });
  if (outcome.conflict) {
    res.status(409).json({ error: 'Category slug already exists' });
    return;
  }
  res.status(201).json({ category: outcome.category });
});

app.patch('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const schema = z.object({
    active: z.boolean().optional(),
    nameEn: z.string().trim().min(2).max(60).optional(),
    nameRu: z.string().trim().min(2).max(60).optional(),
    nameKy: z.string().trim().min(2).max(60).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category update' });
    return;
  }
  const updated = mutateDb((db) => {
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) return null;
    if (parsed.data.active !== undefined) cat.active = parsed.data.active;
    if (parsed.data.nameEn !== undefined) cat.nameEn = parsed.data.nameEn;
    if (parsed.data.nameRu !== undefined) cat.nameRu = parsed.data.nameRu;
    if (parsed.data.nameKy !== undefined) cat.nameKy = parsed.data.nameKy;
    return cat;
  });
  if (!updated) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  res.json({ category: updated });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const removed = mutateDb((db) => {
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) return false;
    product.status = 'REMOVED';
    return true;
  });
  if (!removed) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json({ ok: true });
});

// --- MARKETPLACE ROUTES ---
app.get('/api/categories', (_req, res) => {
  const db = getDb();
  const categories = db.categories
    .filter((c) => c.active)
    .sort((a, b) => a.order - b.order)
    .map((c) => ({
      ...c,
      productCount: db.products.filter((p) => p.categorySlug === c.slug && p.status === 'ACTIVE').length,
    }));
  res.json({ categories });
});

app.get('/api/products', authenticateOptional, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const condition = typeof req.query.condition === 'string' ? req.query.condition.trim() : '';
  const sellerId = typeof req.query.sellerId === 'string' ? req.query.sellerId.trim() : '';
  const includeSold = req.query.includeSold === 'true';
  const studentDeals = req.query.studentDeals === 'true';
  const urgentOnly = req.query.urgent === 'true';
  const bundleOnly = req.query.bundle === 'true';
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';

  let items = db.products.filter((p) => {
    if (p.status === 'REMOVED') return false;
    if (!includeSold && p.status === 'SOLD' && !sellerId) return false;
    if (category && p.categorySlug !== category) return false;
    if (city && p.city.toLowerCase() !== city.toLowerCase()) return false;
    if (condition && p.condition !== condition) return false;
    if (sellerId && p.sellerId !== sellerId) return false;
    if (studentDeals && !(p.studentDiscountPercent && p.studentDiscountPercent > 0)) return false;
    if (urgentOnly && !p.isUrgent) return false;
    if (bundleOnly && !p.isBundle) return false;
    if (minPrice !== null && !Number.isNaN(minPrice) && p.priceKgs < minPrice) return false;
    if (maxPrice !== null && !Number.isNaN(maxPrice) && p.priceKgs > maxPrice) return false;
    if (q) {
      const hay = `${p.title} ${p.description} ${p.city} ${p.locationDetail}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (sort === 'price_asc') {
    items.sort((a, b) => a.priceKgs - b.priceKgs);
  } else if (sort === 'price_desc') {
    items.sort((a, b) => b.priceKgs - a.priceKgs);
  } else {
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const enriched = items.map((p) => enrichProduct(p, db, req.auth?.sub));
  res.json({ products: enriched });
});

app.get('/api/products/:id', authenticateOptional, (req: AuthenticatedRequest, res) => {
  const viewerId = req.auth?.sub;
  const result = mutateDb((db) => {
    const product = db.products.find((p) => p.id === req.params.id && p.status !== 'REMOVED');
    if (!product) return null;
    product.views += 1;
    const enriched = enrichProduct(product, db, viewerId);
    const ratings = db.ratings
      .filter((r) => r.productId === product.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const similar = db.products
      .filter(
        (p) =>
          p.id !== product.id &&
          p.status === 'ACTIVE' &&
          (p.categorySlug === product.categorySlug || p.city === product.city),
      )
      .slice(0, 3)
      .map((p) => enrichProduct(p, db, viewerId));
    return { product: enriched, ratings, similar };
  });

  if (!result) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  res.json(result);
});

app.post('/api/products', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = createProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid listing payload' });
    return;
  }

  const sellerId = req.auth!.sub;
  const data = parsed.data;

  const created = mutateDb((db) => {
    const categoryExists = db.categories.some((c) => c.slug === data.categorySlug && c.active);
    if (!categoryExists) {
      return { error: 'Invalid category selected' as const };
    }
    const now = new Date().toISOString();
    const product: Product = {
      id: `prd-${crypto.randomUUID().slice(0, 8)}`,
      title: data.title,
      description: data.description,
      priceKgs: data.priceKgs,
      categorySlug: data.categorySlug,
      condition: data.condition,
      city: data.city,
      locationDetail: data.locationDetail,
      images: data.images,
      paymentQrUrl: data.paymentQrUrl ?? null,
      autoRotate: data.autoRotate ?? true,
      studentDiscountPercent: data.studentDiscountPercent ?? 0,
      isUrgent: data.isUrgent ?? false,
      isBundle: data.isBundle ?? false,
      svgPlaceholder: data.images.length === 0 ? data.categorySlug : undefined,
      status: 'ACTIVE',
      sellerId,
      views: 0,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    db.products.unshift(product);
    return { product: enrichProduct(product, db, sellerId) };
  });

  if ('error' in created) {
    res.status(400).json({ error: created.error });
    return;
  }
  res.status(201).json(created);
});

app.patch('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = updateProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload' });
    return;
  }

  const outcome = mutateDb((db) => {
    const product = db.products.find((p) => p.id === req.params.id && p.status !== 'REMOVED');
    if (!product) return { status: 404 as const, error: 'Listing not found' };
    if (
      product.sellerId !== req.auth?.sub &&
      !(req.auth?.role === 'ADMIN' && isOwnerAdminEmail(req.auth?.email))
    ) {
      return { status: 403 as const, error: 'Not authorized to modify this listing' };
    }
    const d = parsed.data;
    if (d.title !== undefined) product.title = d.title;
    if (d.description !== undefined) product.description = d.description;
    if (d.priceKgs !== undefined) product.priceKgs = d.priceKgs;
    if (d.categorySlug !== undefined) product.categorySlug = d.categorySlug;
    if (d.condition !== undefined) product.condition = d.condition;
    if (d.city !== undefined) product.city = d.city;
    if (d.locationDetail !== undefined) product.locationDetail = d.locationDetail;
    if (d.status !== undefined) product.status = d.status;
    if (d.images !== undefined) product.images = d.images;
    if (d.paymentQrUrl !== undefined) product.paymentQrUrl = d.paymentQrUrl;
    if (d.autoRotate !== undefined) product.autoRotate = d.autoRotate;
    if (d.studentDiscountPercent !== undefined) product.studentDiscountPercent = d.studentDiscountPercent;
    if (d.isUrgent !== undefined) product.isUrgent = d.isUrgent;
    if (d.isBundle !== undefined) product.isBundle = d.isBundle;
    product.updatedAt = new Date().toISOString();
    return { status: 200 as const, product: enrichProduct(product, db, req.auth?.sub) };
  });

  if (outcome.status !== 200) {
    res.status(outcome.status).json({ error: outcome.error });
    return;
  }
  res.json({ product: outcome.product });
});

app.delete('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const outcome = mutateDb((db) => {
    const product = db.products.find((p) => p.id === req.params.id && p.status !== 'REMOVED');
    if (!product) return 404 as const;
    if (
      product.sellerId !== req.auth?.sub &&
      !(req.auth?.role === 'ADMIN' && isOwnerAdminEmail(req.auth?.email))
    ) {
      return 403 as const;
    }
    product.status = 'REMOVED';
    return 200 as const;
  });
  if (outcome !== 200) {
    res.status(outcome).json({ error: outcome === 404 ? 'Listing not found' : 'Forbidden' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/my-products', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const mine = db.products
    .filter((p) => p.sellerId === req.auth?.sub && p.status !== 'REMOVED')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((p) => enrichProduct(p, db, req.auth?.sub));
  res.json({ products: mine });
});

app.get('/api/sellers/:id', authenticateOptional, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const seller = db.users.find((u) => u.id === req.params.id);
  if (!seller) {
    res.status(404).json({ error: 'Seller not found' });
    return;
  }
  const listings = db.products
    .filter((p) => p.sellerId === seller.id && p.status !== 'REMOVED')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((p) => enrichProduct(p, db, req.auth?.sub));
  const ratings = db.ratings
    .filter((r) => r.sellerId === seller.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ seller: toPublicUser(seller, db), listings, ratings });
});

app.post('/api/products/:id/ratings', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = ratingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid rating' });
    return;
  }
  const reviewerId = req.auth!.sub;
  const outcome = mutateDb((db) => {
    const product = db.products.find((p) => p.id === req.params.id && p.status !== 'REMOVED');
    const reviewer = db.users.find((u) => u.id === reviewerId);
    if (!product || !reviewer) return null;

    const rating = {
      id: `rat-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      sellerId: product.sellerId,
      reviewerId,
      reviewerName: reviewer.name,
      reviewerVerified: reviewer.isStudentVerified,
      score: parsed.data.score,
      comment: parsed.data.comment,
      createdAt: new Date().toISOString(),
    };
    db.ratings.unshift(rating);
    const prodRatings = db.ratings.filter((r) => r.productId === product.id);
    product.ratingCount = prodRatings.length;
    product.ratingAvg = Number(
      (prodRatings.reduce((acc, r) => acc + r.score, 0) / prodRatings.length).toFixed(1),
    );
    return { rating, product: enrichProduct(product, db, reviewerId) };
  });

  if (!outcome) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  res.status(201).json(outcome);
});

app.post('/api/products/:id/report', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = reportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please specify a report reason' });
    return;
  }
  const reporterId = req.auth!.sub;
  const report = mutateDb((db) => {
    const product = db.products.find((p) => p.id === req.params.id);
    const reporter = db.users.find((u) => u.id === reporterId);
    if (!product || !reporter) return null;
    const rec = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productTitle: product.title,
      reporterId,
      reporterName: reporter.name,
      reason: parsed.data.reason,
      details: parsed.data.details,
      status: 'PENDING' as const,
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(rec);
    return rec;
  });
  if (!report) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  res.status(201).json({ report });
});

// --- FAVORITES ---
app.get('/api/favorites', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const userId = req.auth!.sub;
  const favIds = new Set(db.favorites.filter((f) => f.userId === userId).map((f) => f.productId));
  const products = db.products
    .filter((p) => favIds.has(p.id) && p.status !== 'REMOVED')
    .map((p) => enrichProduct(p, db, userId));
  res.json({ products });
});

app.post('/api/favorites/:productId', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.auth!.sub;
  const productId = req.params.productId;
  const result = mutateDb((db) => {
    const exists = db.products.some((p) => p.id === productId && p.status !== 'REMOVED');
    if (!exists) return null;
    const idx = db.favorites.findIndex((f) => f.userId === userId && f.productId === productId);
    let isFavorite = false;
    if (idx >= 0) {
      db.favorites.splice(idx, 1);
      isFavorite = false;
    } else {
      db.favorites.push({ userId, productId, createdAt: new Date().toISOString() });
      isFavorite = true;
    }
    return { isFavorite };
  });
  if (!result) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  res.json(result);
});

// --- REAL IMAGE UPLOAD ---
app.post('/api/uploads', uploadLimiter, requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid image upload payload' });
    return;
  }
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(parsed.data.dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are allowed' });
    return;
  }
  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  const ext = validateImageBuffer(buffer, mime);
  if (!ext) {
    res.status(400).json({ error: 'Image failed validation or exceeded 5MB limit' });
    return;
  }
  const filename = `${crypto.randomUUID()}.${ext}`;
  const target = path.resolve(UPLOADS_DIR, filename);
  if (!target.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination' });
    return;
  }
  fs.writeFileSync(target, buffer);
  res.status(201).json({ url: `/uploads/${filename}`, size: buffer.length, mimeType: mime });
});

// --- MESSAGING & REAL-TIME ---
function buildConversationSummaries(userId: string): ConversationSummary[] {
  const db = getDb();
  const mine = db.conversations
    .filter((c) => c.buyerId === userId || c.sellerId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const summaries: ConversationSummary[] = [];
  for (const conv of mine) {
    const otherId = conv.buyerId === userId ? conv.sellerId : conv.buyerId;
    const otherUser = db.users.find((u) => u.id === otherId);
    const product = db.products.find((p) => p.id === conv.productId);
    if (!otherUser || !product) continue;

    const convMessages = db.messages
      .filter((m) => m.conversationId === conv.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const lastMessage = convMessages.length > 0 ? convMessages[convMessages.length - 1] : null;
    const unreadCount = convMessages.filter(
      (m) => m.senderId !== userId && !m.readBy.includes(userId),
    ).length;

    const sellerUser = db.users.find((u) => u.id === conv.sellerId);
    const effectivePrice =
      (product.studentDiscountPercent ?? 0) > 0
        ? Math.round(product.priceKgs * (1 - (product.studentDiscountPercent ?? 0) / 100))
        : product.priceKgs;

    summaries.push({
      id: conv.id,
      productId: product.id,
      productTitle: product.title,
      productPriceKgs: effectivePrice,
      productImage: product.images[0] || null,
      productPaymentQrUrl: product.paymentQrUrl ?? sellerUser?.paymentQrUrl ?? null,
      buyerId: conv.buyerId,
      sellerId: conv.sellerId,
      otherParticipant: toPublicUser(otherUser, db),
      lastMessage,
      unreadCount,
      updatedAt: conv.updatedAt,
    });
  }
  return summaries;
}

app.get('/api/conversations', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ conversations: buildConversationSummaries(req.auth!.sub) });
});

app.post('/api/conversations', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({ productId: z.string().trim().min(2).max(80) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Product ID is required' });
    return;
  }
  const buyerId = req.auth!.sub;
  const outcome = mutateDb((db) => {
    const product = db.products.find((p) => p.id === parsed.data.productId && p.status !== 'REMOVED');
    if (!product) return { error: 'Listing not found' as const, status: 404 as const };
    if (product.sellerId === buyerId) {
      return { error: 'You cannot start a buyer chat on your own listing' as const, status: 400 as const };
    }
    let conv = db.conversations.find(
      (c) => c.productId === product.id && c.buyerId === buyerId && c.sellerId === product.sellerId,
    );
    if (!conv) {
      conv = {
        id: `conv-${crypto.randomUUID().slice(0, 8)}`,
        productId: product.id,
        buyerId,
        sellerId: product.sellerId,
        updatedAt: new Date().toISOString(),
      };
      db.conversations.unshift(conv);
    }
    return { conv };
  });

  if (!('conv' in outcome) || !outcome.conv) {
    res.status(outcome.status || 400).json({ error: outcome.error });
    return;
  }
  const summaries = buildConversationSummaries(buyerId);
  const summary = summaries.find((s) => s.id === outcome.conv.id);
  res.status(201).json({ conversation: summary });
});

app.get('/api/conversations/:id/messages', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.auth!.sub;
  const result = mutateDb((db) => {
    const conv = db.conversations.find((c) => c.id === req.params.id);
    if (!conv) return { status: 404 as const };
    if (conv.buyerId !== userId && conv.sellerId !== userId) {
      return { status: 403 as const };
    }
    const messages = db.messages
      .filter((m) => m.conversationId === conv.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    for (const m of messages) {
      if (m.senderId !== userId && !m.readBy.includes(userId)) {
        m.readBy.push(userId);
      }
    }
    return { status: 200 as const, messages };
  });

  if (result.status !== 200) {
    res.status(result.status).json({ error: result.status === 404 ? 'Conversation not found' : 'Forbidden' });
    return;
  }
  res.json({ messages: result.messages });
});

function createAndBroadcastMessage(
  conversationId: string,
  senderId: string,
  text: string,
  imageUrl: string | null,
  offerAmountKgs?: number | null,
): { message?: Message; error?: string; status?: number } {
  const trimmed = text.trim();
  if (!trimmed && !imageUrl && !offerAmountKgs) {
    return { error: 'Message text, image, or offer is required', status: 400 };
  }
  if (trimmed.length > 2000) {
    return { error: 'Message exceeds 2000 characters', status: 400 };
  }

  const outcome = mutateDb((db) => {
    const conv = db.conversations.find((c) => c.id === conversationId);
    if (!conv) return { error: 'Conversation not found', status: 404 };
    if (conv.buyerId !== senderId && conv.sellerId !== senderId) {
      return { error: 'Not a participant in this conversation', status: 403 };
    }
    const product = db.products.find((p) => p.id === conv.productId);
    const basePrice = product
      ? (product.studentDiscountPercent ?? 0) > 0
        ? Math.round(product.priceKgs * (1 - (product.studentDiscountPercent ?? 0) / 100))
        : product.priceKgs
      : 0;

    const offer =
      offerAmountKgs && offerAmountKgs > 0
        ? {
            amountKgs: Math.round(offerAmountKgs),
            originalPriceKgs: basePrice || Math.round(offerAmountKgs),
            status: 'PENDING' as const,
          }
        : null;

    const msg: Message = {
      id: `msg-${crypto.randomUUID().slice(0, 10)}`,
      conversationId,
      senderId,
      text: trimmed,
      imageUrl,
      offer,
      readBy: [senderId],
      createdAt: new Date().toISOString(),
    };
    db.messages.push(msg);
    conv.updatedAt = msg.createdAt;
    const recipientId = conv.buyerId === senderId ? conv.sellerId : conv.buyerId;
    return { msg, recipientId };
  });

  if ('error' in outcome) return outcome;

  io.to(`conv:${conversationId}`).emit('message:new', outcome.msg);
  io.to(`user:${outcome.recipientId}`).emit('notification:new', {
    conversationId,
    message: outcome.msg,
  });
  io.to(`user:${senderId}`).emit('conversation:updated', { conversationId });
  io.to(`user:${outcome.recipientId}`).emit('conversation:updated', { conversationId });

  return { message: outcome.msg };
}

app.post('/api/conversations/:id/messages', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    text: z.string().max(2000).default(''),
    imageUrl: z.string().trim().max(300).nullable().optional(),
    offerAmountKgs: z.number().int().min(1).max(50_000_000).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid message payload' });
    return;
  }
  const result = createAndBroadcastMessage(
    req.params.id,
    req.auth!.sub,
    parsed.data.text,
    parsed.data.imageUrl || null,
    parsed.data.offerAmountKgs || null,
  );
  if (result.error) {
    res.status(result.status || 400).json({ error: result.error });
    return;
  }
  res.status(201).json({ message: result.message });
});

app.post(
  '/api/conversations/:id/offers/:messageId/respond',
  requireAuth,
  (req: AuthenticatedRequest, res) => {
    const schema = z.object({ action: z.enum(['ACCEPT', 'DECLINE']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid offer action' });
      return;
    }
    const userId = req.auth!.sub;
    const outcome = mutateDb((db) => {
      const conv = db.conversations.find((c) => c.id === req.params.id);
      if (!conv) return { error: 'Conversation not found', status: 404 as const };
      if (conv.buyerId !== userId && conv.sellerId !== userId) {
        return { error: 'Forbidden', status: 403 as const };
      }
      const msg = db.messages.find(
        (m) => m.id === req.params.messageId && m.conversationId === conv.id,
      );
      if (!msg || !msg.offer) {
        return { error: 'Price offer not found', status: 404 as const };
      }
      if (msg.senderId === userId) {
        return { error: 'You cannot respond to your own price offer', status: 400 as const };
      }
      msg.offer.status = parsed.data.action === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
      conv.updatedAt = new Date().toISOString();
      return {
        status: 200 as const,
        message: msg,
        buyerId: conv.buyerId,
        sellerId: conv.sellerId,
      };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }

    const payload = {
      conversationId: req.params.id,
      messageId: outcome.message.id,
      status: outcome.message.offer!.status,
    };
    io.to(`conv:${req.params.id}`).emit('offer:updated', payload);
    io.to(`user:${outcome.buyerId}`).emit('offer:updated', payload);
    io.to(`user:${outcome.sellerId}`).emit('offer:updated', payload);
    io.to(`user:${outcome.buyerId}`).emit('conversation:updated', { conversationId: req.params.id });
    io.to(`user:${outcome.sellerId}`).emit('conversation:updated', { conversationId: req.params.id });

    res.json({ message: outcome.message });
  },
);

// --- SOCKET.IO REAL-TIME ENGINE ---
io.use((socket, next) => {
  const token = typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : '';
  const payload = verifyToken(token);
  if (!payload) {
    next(new Error('Unauthorized'));
    return;
  }
  socket.data.userId = payload.sub;
  next();
});

io.on('connection', (socket) => {
  const userId = socket.data.userId as string;
  socket.join(`user:${userId}`);

  socket.on('conversation:join', (conversationId: string) => {
    if (typeof conversationId !== 'string') return;
    const db = getDb();
    const conv = db.conversations.find((c) => c.id === conversationId);
    if (conv && (conv.buyerId === userId || conv.sellerId === userId)) {
      socket.join(`conv:${conversationId}`);
    }
  });

  socket.on(
    'message:send',
    (
      payload: { conversationId: string; text?: string; imageUrl?: string | null },
      ack?: (resp: { ok: boolean; message?: Message; error?: string }) => void,
    ) => {
      if (!payload || typeof payload.conversationId !== 'string') {
        ack?.({ ok: false, error: 'Invalid conversation' });
        return;
      }
      const result = createAndBroadcastMessage(
        payload.conversationId,
        userId,
        payload.text || '',
        payload.imageUrl || null,
      );
      if (result.error) {
        ack?.({ ok: false, error: result.error });
      } else {
        ack?.({ ok: true, message: result.message });
      }
    },
  );

  socket.on('message:read', (conversationId: string) => {
    if (typeof conversationId !== 'string') return;
    mutateDb((db) => {
      const conv = db.conversations.find((c) => c.id === conversationId);
      if (!conv || (conv.buyerId !== userId && conv.sellerId !== userId)) return;
      for (const msg of db.messages) {
        if (msg.conversationId === conversationId && msg.senderId !== userId && !msg.readBy.includes(userId)) {
          msg.readBy.push(userId);
        }
      }
    });
    io.to(`user:${userId}`).emit('conversation:updated', { conversationId });
  });
});

// --- VITE DEV / STATIC PRODUCTION HANDLER ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr =
      process.env.DISABLE_HMR === 'true' ||
      Boolean(process.env.K_SERVICE) ||
      Boolean(process.env.APPLET_ID);
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server, path: '/vite-hmr' },
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`StudentMarket KG server listening on http://localhost:${PORT} (0.0.0.0:${PORT})`);
  });
}

startServer();
