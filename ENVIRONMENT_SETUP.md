# Environment Setup & Deployment Guide — Majestic Mess

> **Current Codebase Status:** The frontend **React + TypeScript + Vite** SPA (`src/`) is complete and currently runs against browser `localStorage` (`majestic_mess_state_v3`). Live **MongoDB Atlas** (`MONGODB_URI`) and **Cloudinary** credentials have been verified, preparing the codebase for backend implementation (`Node.js + Express + TypeScript + Mongoose`) deployed on **Railway** alongside the **Vercel** frontend.

---

## 1. Copy `.env.example` to `.env` (Windows PowerShell)

From the repository root:

```powershell
Copy-Item .env.example .env
```

Never commit `.env`, `.env.local`, or `.env.*` secret files. [`.gitignore`](.gitignore) ignores `.env` and `.env.*` while keeping `.env.example` tracked via `!.env.example`.

---

## 2. Configure Local Development

1. Copy `.env.example` to `.env` (or verify your existing `.env`).
2. Fill in:
   - `MONGODB_URI`: Your MongoDB Atlas SRV connection string (URL-encode special characters in passwords).
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: From your Cloudinary Dashboard.
   - `JWT_SECRET` and `COOKIE_SECRET`: Unique CSPRNG secrets (see Section 4).
   - `VITE_API_URL=http://localhost:5000`
3. Run the frontend locally:
   ```powershell
   npm install
   npm run dev
   ```
4. Once the backend service is implemented, it binds `process.env.PORT || 5000` locally with `FRONTEND_URL=http://localhost:5173`.

> **Security rule:** Vite embeds any variable prefixed with `VITE_` into public browser JavaScript bundles. Only put non-sensitive public configuration (such as `VITE_API_URL`) in `VITE_*` variables. Never expose `MONGODB_URI`, `JWT_SECRET`, `COOKIE_SECRET`, or `CLOUDINARY_API_SECRET` to the frontend.

---

## 3. Required vs. Optional Environment Variables

### Required Variables (Full-Stack MongoDB Atlas + Cloudinary + Vercel/Railway)

| Variable | Scope | Where Configured | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | Frontend (Public) | Local `.env` / Vercel | Base HTTPS URL of the Railway backend API |
| `NODE_ENV` | Backend | Railway (`production`) / Local | Selects production runtime security & cookie behavior |
| `PORT` | Backend | Automatically injected by Railway | Port the Express server binds via `process.env.PORT` |
| `APP_NAME` | Backend | Railway / Local | Application display name (`Majestic Mess`) |
| `APP_URL` | Backend | Railway / Local | Public frontend web URL |
| `FRONTEND_URL` | Backend | Railway / Local | Exact CORS origin (`credentials: true`) & email link base URL |
| `BACKEND_URL` | Backend | Railway / Local | Public HTTPS URL of the Railway API service |
| `MONGODB_URI` | Backend (Secret) | Railway / Local | Selected database: **MongoDB Atlas** SRV connection URI |
| `JWT_SECRET` | Backend (Secret) | Railway / Local | Secret for signing short-lived JWTs stored in `httpOnly` cookies |
| `JWT_EXPIRES_IN` | Backend | Railway / Local | Token expiration lifetime (e.g., `7d`) |
| `COOKIE_SECRET` | Backend (Secret) | Railway / Local | Secret used by `cookie-parser` to sign HTTP cookies |
| `CLOUDINARY_CLOUD_NAME` | Backend | Railway / Local | Target Cloudinary account cloud name |
| `CLOUDINARY_API_KEY` | Backend (Secret) | Railway / Local | Cloudinary API key (used server-side only) |
| `CLOUDINARY_API_SECRET` | Backend (Secret) | Railway / Local | Cloudinary API secret (used server-side only) |

> **Database Architecture Note:** **MongoDB Atlas (`MONGODB_URI`)** is the selected database. Railway does **not** automatically provision a MongoDB database, so configure `MONGODB_URI` explicitly in your Railway service **Variables** tab and ensure Atlas Network Access permits Railway outbound traffic (or uses restricted peering/allowed ranges).

### Optional Planned Variables (Not Yet Integrated)

| Variable | Integration | Current Codebase State |
| :--- | :--- | :--- |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME` | Transactional email (Resend) | Password reset pages currently show prototype preview UI without sending email |

---

## 4. Generate Secure Production Secrets

Generate cryptographically strong random secrets before populating Railway variables:

**Using Node.js in PowerShell:**
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Using native Windows PowerShell (.NET CSPRNG):**
```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
($bytes | ForEach-Object { $_.ToString('x2') }) -join ''
```

Run once for `JWT_SECRET` and a second time for `COOKIE_SECRET` (never reuse secrets or template placeholders).

---

## 5. Configure Environment Variables in Railway (Backend Service)

1. Deploy your backend service to Railway (do **not** assume an automatic MongoDB database is created — use your verified **MongoDB Atlas** cluster).
2. In your Railway backend service -> **Variables** tab, configure:
   - `NODE_ENV=production`
   - `APP_NAME=Majestic Mess`
   - `APP_URL=https://your-frontend.vercel.app`
   - `FRONTEND_URL=https://your-frontend.vercel.app`
   - `BACKEND_URL=https://your-railway-service.up.railway.app`
   - `MONGODB_URI=<your_verified_mongodb_atlas_srv_uri>`
   - `JWT_SECRET=<generated_64_char_csprng_secret>`
   - `JWT_EXPIRES_IN=7d`
   - `COOKIE_SECRET=<generated_64_char_csprng_secret>`
   - `CLOUDINARY_CLOUD_NAME=<your_cloud_name>`
   - `CLOUDINARY_API_KEY=<your_api_key>`
   - `CLOUDINARY_API_SECRET=<your_api_secret>`
3. **Do NOT manually hardcode `PORT` in production** — Railway injects `PORT` dynamically, and Express must listen on `process.env.PORT`.
4. Ensure no `http://localhost:*` URLs remain in `APP_URL`, `FRONTEND_URL`, or `BACKEND_URL` in production.

---

## 6. Configure Frontend Variables in Vercel

1. Import the frontend repository into Vercel:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
2. Under **Project Settings -> Environment Variables**, add:
   - `VITE_API_URL=https://your-railway-service.up.railway.app`
3. Never place backend secrets (`MONGODB_URI`, `JWT_SECRET`, `COOKIE_SECRET`, `CLOUDINARY_API_SECRET`) in Vercel Vite environment variables.
