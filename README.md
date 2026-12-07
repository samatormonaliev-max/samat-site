# StudentMarket KG — Full-Stack Marketplace Ecosystem

StudentMarket KG is a campus-first marketplace platform built for university students and residents across Kyrgyzstan (Bishkek, Osh, Karakol, Jalal-Abad, Naryn), supporting Kyrgyz (`ky`), Russian (`ru`), and English (`en`) localization and Kyrgyz som (`KGS`) pricing.

## Project Structure

- `server.ts` & `server/` — Shared Node.js + Express REST API, Socket.IO real-time messaging server, `scrypt` password hashing, JWT authentication, rate limiting, and image upload validation (`/uploads`).
- `src/` — Responsive React + TypeScript + Tailwind CSS + React Router web application and role-protected Admin Dashboard (`/admin`).
- `mobile/` — React Native + Expo (Android & iOS) mobile application connecting to the same REST API and Socket.IO backend.
- `prisma/schema.prisma` — Relational PostgreSQL schema for production database deployments.

## Web & Backend Installation

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure secrets as needed:
   ```bash
   cp .env.example .env
   ```
3. Run the development server (Express API + Socket.IO + Vite on port `3000`):
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Mobile App (Android & iOS via Expo)

1. Navigate to `mobile/` and install Expo dependencies:
   ```bash
   cd mobile
   npm install
   ```
2. Set `EXPO_PUBLIC_API_URL` to your running backend URL (e.g. `http://<YOUR_LAN_IP>:3000` or deployed HTTPS URL).
3. Launch on iOS Simulator, Android Emulator, or Expo Go:
   ```bash
   npx expo start
   ```

## Key Features Implemented

- **12 Web Pages**: Home, Catalog, Categories (all 10 official categories), Product Details, Favorites, Real-Time Messages, User Profile & Settings, Seller Profile, Login, Registration, 5-Step Product Publisher (with live camera capture, gallery compression, and upload progress), My Listings, and Admin Console.
- **Role-Based Admin Console (`/admin`)**: First-run admin claim bootstrap (`POST /api/admin/bootstrap`), platform KPIs, student verification approvals, user moderation, report queue resolution, and category management.
- **Security Safeguards**: `crypto.scryptSync` password hashing, in-memory/SecureStore Bearer JWTs, rate limiting on auth/uploads/API, Zod input validation, MIME + magic-byte image checks, and path-confined upload serving.
