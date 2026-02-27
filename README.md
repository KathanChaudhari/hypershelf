# HypeShelf

Task: A simple shared recommendations hub, where you can add movie from tmdb (or manually), write blurbs and share it to public

Summary: public view with limited recs, signin to see all recommendations with "added by", use filters, then MyShelf to add/delete your movies,add tmdb api to directly search movies and select, then go "/admin" with password to change role to admin, and then refresh page, you will able to delete all movies, use/replace staff pick.

---



## Features

### Public
- Landing page with **HypeShelf** branding + tagline
- Read-only preview of latest recommendations (limited preview for signed-out users)
- “Sign in to add yours” CTA powered by Clerk

### Signed-in
- Browse all recommendations + filter by genre
- See who added what
- From myshelf add a recommendation:
    - (optional) TMDB poster + TMDB link via search
    - title
    - genre
    - link
    - short blurb
    - browse through your list(movie you rec) and can delete your recommendation

### Roles
Two roles enforced **server-side** in Convex:

- **admin**
  - can delete any recommendation
  - can mark exactly **one** recommendation as “Staff Pick” (or replaces it to another)
- **user**
  - can browse through all recommendation
  - can create recommendations
  - can delete **only their own** recommendations

Role is stored in **Clerk `publicMetadata.role`** and read by Convex from the authenticated identity.

---

## Tech Stack
- Next.js (App Router) + TypeScript
- Clerk (auth)
- Convex (data + backend logic)
- TailwindCSS
- TMDB API (search + poster)

---

## Setup

### 1) Install
```bash
npm install
```

### 2) Environment variables

Create .env.local in the project root:
```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...


# Convex
CONVEX_DEPLOYMENT=..
NEXT_PUBLIC_CONVEX_URL=...
NEXT_PUBLIC_CONVEX_SITE_URL=..
CLERK_JWT_ISSUER_DOMAIN=..


# TMDB(if you want to search and directly add, else optional )
TMDB_READ_TOKEN=...
TMDB_API_KEY=...

# Admin role toggle (dev-only)
ADMIN_TOGGLE_PASS=your_password_here

```

### 3) Convex
If you haven’t already:

```bash
npx convex dev
```

This will generate Convex types in convex/_generated.

### 4) Run the app

```bash
npm run dev
```

## Pages / Routes

- **Public home:** `http://localhost:3000`
- **Shelf (signed-in):** `http://localhost:3000/shelf`
- **Admin toggle (dev-only):** `http://localhost:3000/admin`

---

## TMDB Notes

- Search endpoint is proxied through `app/api/tmdb/search` so the client never sees secrets.
- Posters use `https://image.tmdb.org/t/p/w500...`
- Ensure `next.config.ts` allows TMDB images via `images.remotePatterns`.

---

## Role / Admin Notes

### Where the role lives
Role is stored in Clerk user metadata:

- `publicMetadata.role = "admin" | "user"`

### Why this approach
- Convex can read Clerk identity claims directly (no duplicated role table in Convex).
- Role checks are enforced in Convex mutations (secure + consistent).

### Dev-only role toggle
The `/admin` page exists only to make local testing easy:
- User enters the password (`ADMIN_TOGGLE_PASS`)
- Server updates `publicMetadata.role`

**Security note:** This route/page should not be enabled in production, it's just easier way to check admin/user.

---

## Data model (Convex)

### Table: `recommendations`
- `title: string`
- `genre: string`
- `link: string`
- `blurb: string`
- `createdByUserId: string`
- `createdByName: string`
- `createdByEmail?: string` 
- `isStaffPick: boolean`
- `createdAt: number`
- `updatedAt: number`
- `posterUrl?: string`
- `tmdbId?: number`

### Indexes
- `by_createdAt`
- `by_genre`
- `by_staffPick`
- `by_user`

---

## Server-side access control (Convex)

- `createRec`: requires signed-in identity
- `deleteRec`: requires signed-in identity AND (owner OR admin)
- `markStaffPick`: admin only; ensures only one staff pick exists at a time

This ensures role-based rules are enforced even if someone bypasses the UI.

---

## Project structure (high level)

- `app/`
  - `layout.tsx` *(wraps app with ClerkProvider + ConvexClientProvider)*
  - `ConvexClientProvider.tsx` *(Convex React client + Clerk token integration)*
  - `page.tsx` *(home)*
  - `shelf/page.tsx` *(signed-in experience)*
  - `admin/page.tsx` *(dev-only role toggle)*
  - `api/`
    - `tmdb/search/route.ts`
    - `admin/role/route.ts` *(dev-only helper)*
  - `components/` *(UI components)*

- `convex/`
  - `schema.ts` *(Convex data model + indexes)*
  - `recommendations.ts` *(queries/mutations)*
  - `roles.ts` *(query for current user role, read from Clerk identity claims)*
  - `lib/auth.ts` *(auth + role helpers: requireIdentity / requireAdmin / getUserRole)*
  - `test.ts` *(whoAmI helper, if included)*
  - `_generated/` *(Convex generated types / api bindings)*

  ## Features to make it fun (roadmap)

- **One movie = one entry (no duplicates)**
  - Prevent the same movie from being added multiple times.
  - Use a stable identifier (e.g., `tmdbId` or normalized `link`) and enforce uniqueness per group.

- **Friends groups (not public)**
  - Replace the public shelf model with **group-based shelves**.
  - Users create/join groups using group IDs (invite link / code), and only group members can view/add.
  - it's friends hub not review site

- **Comments + threads per movie**
  - Add a comment under each movie with replies (threaded conversations).
  - Keep it lightweight and fun (banter + serious takes), more like a group chat attached to a movie.
