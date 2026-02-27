# Xsiter - Architecture Document

## Overview
פלטפורמת SaaS ליצירה, ניהול ומכירה של תוכן דיגיטלי (קורסים, פגישות 1:1, וובינרים).
כל משתמש (יוצר תוכן) מקבל לוח בקרה לניהול העסק שלו.

---

## Architecture Philosophy

**Scalability first, complexity later.**

הבחירה: **Modular Monolith → Microservices**
- מתחילים עם monolith מודולרי שקל לפרק
- כל module עצמאי עם API פנימי ברור
- כשמגיעים לצוואר בקבוק - מפרקים את ה-module הרלוונטי לשירות נפרד

---

## Tech Stack (Scale-Ready)

| Layer | Technology | Why |
|-------|-----------|-----|
| **Frontend** | Next.js 14 (App Router) | SSR, ISR, Edge Runtime, Vercel deploy |
| **Backend** | Next.js API Routes + tRPC | Type-safe, serverless-ready, zero config |
| **Database** | PostgreSQL (Neon) | Serverless Postgres, auto-scaling, branching |
| **Cache** | Redis (Upstash) | Serverless Redis, per-request pricing |
| **Queue** | Upstash QStash | Serverless message queue, retries, scheduling |
| **Auth** | NextAuth.js / Auth.js | Built-in OAuth, JWT, session management |
| **Video** | Vimeo API | Hosting + embedding + analytics |
| **AI** | OpenAI GPT-4o | Course outline generation |
| **Payments** | Stripe | Subscriptions + one-time + global |
| **Storage** | Cloudflare R2 | S3-compatible, zero egress fees |
| **CDN** | Vercel Edge / Cloudflare | Global, automatic |
| **Monitoring** | Sentry + Vercel Analytics | Errors + performance |
| **ORM** | Prisma | Type-safe DB access, migrations |

---

## Why This Stack Scales

### 1. Serverless Backend (Next.js API Routes)
- כל request = function חדש
- אין שרתים לנהל
- Vercel מסקייל אוטומטית ל-thousands of concurrent requests
- אפשר לעבור ל-self-hosted עם Docker בכל שלב

### 2. Neon (Serverless PostgreSQL)
- Connection pooling מובנה (pgBouncer)
- Auto-suspend כשאין traffic (חוסך כסף)
- Branching - מסד נתונים לכל PR
- Read replicas בלחיצה
- Scale to zero → Scale to millions

### 3. Upstash Redis
- Serverless - משלמים per request
- Global replication
- Cache invalidation patterns
- Rate limiting
- Session storage

### 4. Edge Computing
- Next.js Middleware רץ על ה-Edge (auth checks, redirects)
- Static pages cached globally
- ISR - regenerate pages on demand

### 5. Stateless Design
- שום state על השרת
- הכל ב-DB / Redis / Object Storage
- כל instance יכול לטפל בכל request

---

## Database Schema

### Multi-tenant Design
כל טבלה כוללת `user_id` (tenant) עם index.
Row-Level Security patterns עם Prisma middleware.

```prisma
// schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============ AUTH ============

model User {
  id              String    @id @default(cuid())
  email           String    @unique
  passwordHash    String
  name            String
  avatarUrl       String?
  plan            Plan      @default(TRIAL)
  trialEndsAt     DateTime?
  stripeCustomerId String?
  settings        Json      @default("{}")
  
  courses         Course[]
  meetings        Meeting[]
  webinars        Webinar[]
  customers       Customer[]
  leads           Lead[]
  purchases       Purchase[]
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}

enum Plan {
  TRIAL
  BASIC
  PRO
  ENTERPRISE
}

// ============ CONTENT ============

model Course {
  id              String    @id @default(cuid())
  userId          String
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  title           String
  description     String?   @db.Text
  shortDescription String?
  price           Decimal   @default(0) @db.Decimal(10,2)
  currency        String    @default("ILS")
  imageUrl        String?
  status          ContentStatus @default(DRAFT)
  aiGenerated     Boolean   @default(false)
  startDate       DateTime?
  settings        Json      @default("{}")
  
  lessons         Lesson[]
  purchases       Purchase[]
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([userId, status])
  @@index([userId, createdAt])
}

model Lesson {
  id              String    @id @default(cuid())
  courseId         String
  course          Course    @relation(fields: [courseId], references: [id], onDelete: Cascade)
  
  title           String
  description     String?   @db.Text
  content         String?   @db.Text
  vimeoVideoId    String?
  videoUrl        String?
  durationMinutes Int?
  sortOrder       Int       @default(0)
  isFreePreview   Boolean   @default(false)
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([courseId, sortOrder])
}

model Meeting {
  id              String    @id @default(cuid())
  userId          String
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  title           String
  description     String?   @db.Text
  price           Decimal   @default(0) @db.Decimal(10,2)
  currency        String    @default("ILS")
  durationMinutes Int       @default(60)
  imageUrl        String?
  status          ContentStatus @default(DRAFT)
  startDate       DateTime?
  calendarLink    String?
  settings        Json      @default("{}")
  
  purchases       Purchase[]
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([userId, status])
}

model Webinar {
  id              String    @id @default(cuid())
  userId          String
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  title           String
  description     String?   @db.Text
  price           Decimal   @default(0) @db.Decimal(10,2)
  currency        String    @default("ILS")
  imageUrl        String?
  status          ContentStatus @default(DRAFT)
  scheduledAt     DateTime?
  durationMinutes Int?
  maxParticipants Int?
  meetingUrl      String?
  settings        Json      @default("{}")
  
  purchases       Purchase[]
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([userId, status])
}

enum ContentStatus {
  DRAFT
  ACTIVE
  ARCHIVED
}

// ============ BUSINESS ============

model Customer {
  id              String    @id @default(cuid())
  userId          String
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  name            String?
  email           String?
  phone           String?
  city            String?
  source          String?   @default("website")
  notes           String?   @db.Text
  
  purchases       Purchase[]
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@unique([userId, email])
  @@unique([userId, phone])
  @@index([userId])
}

model Purchase {
  id              String    @id @default(cuid())
  userId          String
  user            User      @relation(fields: [userId], references: [id])
  customerId      String
  customer        Customer  @relation(fields: [customerId], references: [id])
  
  itemType        ItemType
  courseId         String?
  course          Course?   @relation(fields: [courseId], references: [id])
  meetingId       String?
  meeting         Meeting?  @relation(fields: [meetingId], references: [id])
  webinarId       String?
  webinar         Webinar?  @relation(fields: [webinarId], references: [id])
  
  amount          Decimal   @db.Decimal(10,2)
  currency        String    @default("ILS")
  stripePaymentId String?
  status          PurchaseStatus @default(COMPLETED)
  
  createdAt       DateTime  @default(now())
  
  @@index([userId, createdAt])
  @@index([customerId])
}

enum ItemType {
  COURSE
  MEETING
  WEBINAR
}

enum PurchaseStatus {
  PENDING
  COMPLETED
  REFUNDED
}

model Lead {
  id              String    @id @default(cuid())
  userId          String
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  name            String?
  phone           String?
  email           String?
  interest        String?
  source          String    @default("website")
  city            String?
  childName       String?
  childAge        String?
  message         String?   @db.Text
  
  meetingStatus   MeetingStatus @default(WAITING)
  meetingDate     DateTime?
  meetingTime     String?
  notes           String?   @db.Text
  whatsappSent    Boolean   @default(false)
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([userId, createdAt])
  @@index([userId, meetingStatus])
}

enum MeetingStatus {
  WAITING
  SCHEDULED
  COMPLETED
  CANCELLED
}
```

---

## API Architecture (tRPC)

Type-safe API - no REST boilerplate, auto-generated types shared between frontend and backend.

```
src/server/routers/
├── _app.ts          # Root router
├── auth.ts          # Register, login, me
├── dashboard.ts     # Stats, chart data
├── courses.ts       # CRUD + AI generate
├── lessons.ts       # CRUD + reorder
├── meetings.ts      # CRUD
├── webinars.ts      # CRUD
├── customers.ts     # List, details
├── leads.ts         # CRUD + webhook
└── purchases.ts     # List, create
```

### Caching Strategy
```
Dashboard stats  → Redis (TTL: 5 min)
Course list      → Redis (invalidate on CRUD)
Public pages     → ISR (revalidate: 60s)
User session     → Redis (TTL: 7 days)
AI generations   → Redis (TTL: 24h, dedup)
```

---

## Project Structure

```
xsiter/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   └── register/
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx      # Sidebar + Header
│   │   │   ├── page.tsx        # Dashboard
│   │   │   ├── courses/
│   │   │   ├── meetings/
│   │   │   ├── webinars/
│   │   │   ├── leads/
│   │   │   ├── marketing/
│   │   │   └── settings/
│   │   ├── api/
│   │   │   └── trpc/[trpc]/    # tRPC handler
│   │   ├── layout.tsx
│   │   └── page.tsx            # Landing page
│   │
│   ├── components/
│   │   ├── ui/                 # shadcn/ui components
│   │   ├── layout/             # Sidebar, Header
│   │   ├── dashboard/          # Stats, Chart
│   │   ├── courses/            # CourseCard, CourseForm, AIGenerator
│   │   ├── meetings/           # MeetingCard, MeetingForm
│   │   ├── webinars/           # WebinarCard, WebinarForm
│   │   └── leads/              # LeadTable, LeadModal
│   │
│   ├── server/
│   │   ├── db.ts               # Prisma client
│   │   ├── routers/            # tRPC routers
│   │   ├── services/           # Business logic
│   │   │   ├── ai.ts           # OpenAI integration
│   │   │   ├── vimeo.ts        # Vimeo API
│   │   │   ├── stripe.ts       # Payments
│   │   │   └── email.ts        # Notifications
│   │   └── trpc.ts             # tRPC context + middleware
│   │
│   ├── lib/
│   │   ├── utils.ts
│   │   └── validations.ts      # Zod schemas
│   │
│   └── styles/
│       └── globals.css
│
├── prisma/
│   └── schema.prisma
│
├── public/
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── package.json
└── README.md
```

---

## Scaling Path

### Stage 1: MVP (0 → 100 users)
- Single Next.js app on Vercel
- Neon free tier (PostgreSQL)
- Upstash free tier (Redis)
- Total cost: ~$0-20/month

### Stage 2: Growth (100 → 1,000 users)
- Vercel Pro ($20/month)
- Neon Pro (auto-scaling)
- Upstash Pro
- Cloudflare R2 for media
- Total cost: ~$50-100/month

### Stage 3: Scale (1,000 → 10,000 users)
- Vercel Enterprise or self-hosted on K8s
- Neon with read replicas
- Background jobs with QStash/BullMQ
- CDN for video thumbnails
- Total cost: ~$200-500/month

### Stage 4: High Scale (10,000+ users)
- Split monolith: Auth, Content, Payments, Analytics
- Dedicated PostgreSQL cluster
- Redis Cluster
- Event-driven architecture (Kafka/NATS)
- Multiple regions

---

## MVP Phases

### Phase 1 - Foundation (Week 1-2)
- [x] Project setup (Next.js + Prisma + tRPC)
- [ ] Auth (register, login, JWT sessions)
- [ ] Database schema + migrations
- [ ] Layout: Sidebar + Header (responsive)
- [ ] Dashboard with mock data
- [ ] Basic UI components (shadcn/ui)

### Phase 2 - Courses (Week 3-4)
- [ ] Courses CRUD
- [ ] AI course outline generator (OpenAI)
- [ ] Lessons CRUD with drag-and-drop reorder
- [ ] Vimeo video embedding
- [ ] Course list with filters + search

### Phase 3 - Meetings & Webinars (Week 5)
- [ ] 1 on 1 Meetings CRUD
- [ ] Webinars CRUD
- [ ] Calendar/scheduling integration

### Phase 4 - Business (Week 6)
- [ ] Leads management + modal (per Figma)
- [ ] Customers list
- [ ] Purchases tracking
- [ ] Dashboard with real data + charts

### Phase 5 - Payments & Public (Week 7-8)
- [ ] Stripe integration (checkout + webhooks)
- [ ] Public course/sales pages
- [ ] Purchase flow
- [ ] Subscription plans (trial/basic/pro)

### Phase 6 - Polish (Week 9-10)
- [ ] Marketing section
- [ ] Email notifications (Resend)
- [ ] Mobile responsive polish
- [ ] SEO + OG tags
- [ ] Error handling + loading states
