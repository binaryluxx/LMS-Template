<div align="center">
  <img src="docs/banner.svg" alt="LMS Template — website publik, LMS, ujian online, dan absensi guru" width="100%" />

  <h1>LMS Template</h1>

  <p>
    Template <strong>Learning Management System</strong> siap pakai untuk sekolah, pesantren,
    kampus, atau lembaga kursus. Website publik, ujian online, absensi guru, dan panel admin —
    dalam satu monorepo.
  </p>

  <p>
    <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white&style=flat-square" />
    <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0b1a2a&style=flat-square" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white&style=flat-square" />
    <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square" />
    <img alt="Fastify" src="https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white&style=flat-square" />
    <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white&style=flat-square" />
    <img alt="Redis" src="https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white&style=flat-square" />
    <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square" />
    <img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-8B5CF6?style=flat-square" />
  </p>

  <p>
    <a href="#-fitur">Fitur</a> ·
    <a href="#-tech-stack">Tech Stack</a> ·
    <a href="#-arsitektur">Arsitektur</a> ·
    <a href="#-quick-start">Quick Start</a> ·
    <a href="#-integrasi-ke-project-anda">Integrasi</a> ·
    <a href="#-api">API</a> ·
    <a href="#-faq">FAQ</a>
  </p>
</div>

---

## 📦 Apa ini?

**LMS Template** adalah fondasi aplikasi pendidikan yang bisa langsung dijalankan dan
dikustomisasi. Semua konten, logo, dan identitas sekolah **sengaja dikosongkan** — Anda
memulai dari kanvas bersih, bukan dari data contoh yang harus dihapus satu per satu.

- **Frontend** — Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, Motion, Phosphor Icons.
- **Backend** — Fastify 5, Drizzle ORM, PostgreSQL (atau PGlite untuk mode dev), Redis (opsional).
- **Fitur** — website profil, berita, prestasi, galeri, ujian online dengan anti-cheat,
  absensi guru berbasis selfie + geofence, dan panel admin.
- **Siap integrasi** — adapter data `mock` / `api` / `auto` membuat frontend bisa jalan
  sendiri tanpa backend, lalu beralih ke API nyata tanpa mengubah komponen.

> **Catatan rilis:** repository ini tidak menyertakan logo, foto sekolah, data siswa/guru,
> kredensial produksi, atau tautan situs live mana pun.

### 🖼️ Pratinjau

| Beranda | Portal Ujian |
| --- | --- |
| ![Beranda LMS Template](docs/preview-home.png) | ![Portal ujian](docs/preview-ujian.png) |

| Panel Admin | Daftar Berita (kosong) |
| --- | --- |
| ![Login admin](docs/preview-admin.png) | ![Halaman berita kosong](docs/preview-berita.png) |

---

## ✨ Fitur

| Modul | Yang tersedia |
| --- | --- |
| 🌐 **Website publik** | Profil institusi, program, berita, prestasi, galeri, kontak, SEO (metadata, sitemap, robots, JSON-LD), ISR |
| 📝 **Berita & pengumuman** | Kategori, pencarian, cursor pagination, editor admin, sanitasi HTML |
| 🏆 **Prestasi** | Level kabupaten → internasional, pencarian, filter, halaman detail |
| 🖼️ **Galeri** | Filter tahun, pencarian, album, halaman detail |
| 🎓 **Ujian online** | Mapel, ujian PG + essay, timer server, session lock 1 akun 1 perangkat, anti-cheat, penilaian otomatis, koreksi essay |
| 🧑‍🏫 **Absensi guru** | Login guru, selfie kamera, geofence GPS, rekap harian, ekspor XLSX dengan foto |
| 🛠️ **Panel admin** | Profil institusi, konten beranda, berita, prestasi, galeri, akun siswa, absensi, LMS |
| 🔐 **Keamanan** | JWT HttpOnly, bcrypt, rate limit login, validasi Zod, sanitasi XSS, RBAC, Helmet |
| ⚡ **Data adapter** | `mock` (tanpa backend), `api` (wajib backend), `auto` (fallback aman) |
| 📱 **Responsif** | Mobile-first, navigasi aksesibel, animasi menghormati `prefers-reduced-motion` |

---

## 🧰 Tech Stack

<table>
  <tr>
    <td valign="top" width="33%">
      <h3>Frontend</h3>
      <ul>
        <li>Next.js 16 (App Router, Turbopack)</li>
        <li>React 19 + TypeScript</li>
        <li>Tailwind CSS v4</li>
        <li>Motion (animasi)</li>
        <li>Phosphor Icons</li>
        <li>next/font (Inter &amp; Outfit)</li>
      </ul>
    </td>
    <td valign="top" width="33%">
      <h3>Backend</h3>
      <ul>
        <li>Fastify 5</li>
        <li>Drizzle ORM</li>
        <li>PostgreSQL 16 / PGlite</li>
        <li>Redis 7 / cache in-memory</li>
        <li>JWT HttpOnly + bcrypt</li>
        <li>Zod + sanitize-html</li>
        <li>ExcelJS</li>
      </ul>
    </td>
    <td valign="top" width="33%">
      <h3>Tooling</h3>
      <ul>
        <li>ESLint 9</li>
        <li>Vitest</li>
        <li>Drizzle Kit</li>
        <li>Docker Compose</li>
        <li>concurrently</li>
        <li>tsx</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🏗️ Arsitektur

```mermaid
flowchart LR
  U([Pengguna]) --> FE["Frontend<br/>Next.js 16 · App Router"]

  FE -->|NEXT_PUBLIC_DATA_MODE=mock| M[(Data mock<br/>di memori)]
  FE -->|NEXT_PUBLIC_DATA_MODE=api/auto| API["Backend<br/>Fastify 5"]

  API --> DB[(PostgreSQL 16<br/>atau PGlite)]
  API --> CACHE[(Redis<br/>atau in-memory)]
  API --> FILES[/Uploads<br/>foto absensi/]
  API -.->|revalidate ISR| FE

  subgraph Auth
    ADMIN[Admin JWT]
    TEACHER[Guru JWT]
    STUDENT[Siswa JWT]
  end

  API --- Auth
```

**Tiga mode data** — satu-satunya saklar yang perlu Anda pahami saat integrasi:

| Mode | Perilaku | Cocok untuk |
| --- | --- | --- |
| `mock` | Memakai data in-memory di frontend. Tanpa backend. | Desain UI, demo cepat, kontribusi frontend |
| `api` | Wajib backend. Error API ditampilkan apa adanya. | Produksi / staging |
| `auto` | Coba backend; fallback ke mock bila tidak terjangkau. | Development full-stack |

> Login demo frontend memakai `guru / guru123` dan `siswa / siswa123`. Panel admin
> memerlukan backend aktif (`api` atau `auto`).

---

## 🗂️ Struktur Project

```text
LMS-Template/
├── frontend/                  # Next.js 16
│   ├── app/                   # Rute: /, /berita, /prestasi, /galeri, /ujian, /absensi, /admin
│   ├── components/            # UI + modul ujian & absensi
│   ├── lib/
│   │   ├── api.ts             # Adapter konten publik (mock/api/auto)
│   │   ├── ujian.ts           # Adapter LMS
│   │   ├── absensi.ts         # Adapter presensi guru
│   │   ├── data/              # Data mock (kosong secara default)
│   │   └── site.ts            # Nama, URL, navigasi, kontak
│   └── public/                # Aset statis (placeholder.png)
├── backend/                   # Fastify 5
│   ├── src/
│   │   ├── routes/            # auth, public, admin, student, teacher, exam, attendance
│   │   ├── db/                # schema, client, migrate, site-settings
│   │   ├── lib/               # sanitasi, slug, rate limit, upload, geo, grade
│   │   └── seed.ts            # Admin + akun demo minimal
│   ├── drizzle/               # Migrasi SQL
│   └── scripts/               # smoke, reset-db, launch-dev
├── docs/                      # Banner & screenshot README
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start

### Prasyarat

- **Node.js 20+** dan npm
- **Docker** (opsional, untuk PostgreSQL + Redis)
- Tanpa Docker? Backend otomatis memakai **PGlite** (PostgreSQL embedded) dan cache in-memory.

### Opsi A — Frontend saja (paling cepat, tanpa backend)

```bash
cd frontend
npm install
npm run dev
```

Buka **http://localhost:7777**. Mode default `mock`, jadi semua halaman publik dan
login demo ujian/absensi langsung berjalan.

### Opsi B — Full stack (frontend + backend)

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env          # Windows: copy .env.example .env
npm run db:migrate
npm run db:seed
npm run dev                   # http://localhost:4000
```

**2. Frontend** (terminal kedua)

```bash
cd frontend
npm install
cp .env.example .env.local    # Windows: copy .env.example .env.local
npm run dev                   # http://localhost:7777
```

Atur di `frontend/.env.local`:

```env
NEXT_PUBLIC_DATA_MODE=auto
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SITE_URL=http://localhost:7777
REVALIDATE_TOKEN=token-rahasia-yang-sama-dengan-backend
```

Lalu di `backend/.env`:

```env
CORS_ORIGIN=http://localhost:7777
REVALIDATE_URL=http://localhost:7777/api/revalidate
REVALIDATE_TOKEN=token-rahasia-yang-sama-dengan-backend
```

### Opsi C — Satu perintah dari root

```bash
npm install
npm run dev        # backend + frontend bersamaan
```

> Root `npm run dev` hanya menjalankan proses. Pastikan `.env`, migrasi, dan seed
> sudah disiapkan seperti pada Opsi B.

### 🔑 Akun demo

| Peran | Username | Password | Akses |
| --- | --- | --- | --- |
| Admin | `admin` | `admin123` | `/admin` — hanya dengan backend aktif |
| Guru | `guru` | `guru123` | `/absensi`, `/ujian/login/guru` |
| Siswa | `siswa` | `siswa123` | `/ujian/login/siswa` |

> **Ganti semua password demo sebelum produksi.** Untuk produksi, hapus akun demo
> dari `backend/src/seed.ts` dan `frontend/lib/data/`.

---

## 🔌 Integrasi ke Project Anda

Template ini bisa dipakai dengan tiga cara: **fork repositori**, **copy folder** ke
project yang sudah ada, atau **jadikan referensi arsitektur**. Ikuti langkah berikut.

### 1. Dapatkan kode

```bash
git clone https://github.com/<username>/LMS-Template.git
cd LMS-Template
# atau: fork lewat GitHub, lalu clone hasil fork
```

### 2. Ganti identitas & branding

| Yang ingin diubah | File |
| --- | --- |
| Nama, tagline, URL, email, alamat, navigasi | `frontend/lib/site.ts` |
| Profil default, visi/misi, program, testimoni, statistik | `frontend/lib/site-settings.ts` + `backend/src/db/site-settings.ts` |
| Warna & token desain | `frontend/app/globals.css` |
| Font | `frontend/app/layout.tsx` |
| Wordmark teks (tanpa file logo) | `frontend/components/BrandMark.tsx` |
| Logo/favicon Anda sendiri | Tambah `frontend/public/logo.png` dan `frontend/app/icon.png`, lalu render di komponen yang diinginkan |
| Konten hero | `frontend/components/home/Hero.tsx` |
| Koordinat geofence absensi | `frontend/lib/data/teachers.ts` **dan** `backend/src/lib/geo.ts` |
| Akun demo | `frontend/lib/data/teachers.ts`, `frontend/lib/data/ujian.ts`, `backend/src/seed.ts` |

> Template ini sengaja **tidak membawa file logo**. Setelah menjalankan aplikasi,
> sebagian besar identitas juga bisa diubah tanpa deploy lewat **Admin → Profil Institusi**
> dan **Admin → Konten Beranda**.

### 3. Hubungkan backend

1. Salin `backend/.env.example` → `backend/.env`.
2. Isi `DATABASE_URL` (atau biarkan kosong untuk PGlite) dan `JWT_SECRET`.
3. Jalankan `npm run db:migrate && npm run db:seed`.
4. Salin `frontend/.env.example` → `frontend/.env.local`.
5. Set `NEXT_PUBLIC_DATA_MODE=auto` dan `NEXT_PUBLIC_API_URL`.
6. Samakan `REVALIDATE_TOKEN` di kedua sisi.

### 4. Isi konten

Masuk ke `/admin` dengan akun admin, lalu tambahkan:

- Profil institusi & konten beranda
- Berita, prestasi, dan galeri
- Akun siswa
- Mapel & ujian (lewat akun guru atau tab LMS di admin)
- Absensi guru (akun guru)

### 5. Deploy

**Frontend (Vercel / Node.js):**

```env
NEXT_PUBLIC_SITE_URL=https://lms.example.com
NEXT_PUBLIC_DATA_MODE=api
NEXT_PUBLIC_API_URL=https://api.example.com
REVALIDATE_TOKEN=<secret>
```

**Backend (VPS / Docker / PaaS):**

```env
NODE_ENV=production
DATABASE_URL=postgres://...
REDIS_URL=redis://...
JWT_SECRET=<minimal 32 karakter acak>
COOKIE_SECURE=true
CORS_ORIGIN=https://lms.example.com
REVALIDATE_URL=https://lms.example.com/api/revalidate
REVALIDATE_TOKEN=<secret>
```

Checklist produksi:

- [ ] Ganti password admin & hapus akun demo.
- [ ] Gunakan `JWT_SECRET` acak dan `COOKIE_SECURE=true` (HTTPS).
- [ ] Set `CORS_ORIGIN` ke domain frontend saja.
- [ ] Set `NEXT_PUBLIC_SITE_URL` ke domain publik.
- [ ] Jalankan migrasi database sebelum deploy.
- [ ] Backup database & folder `uploads/`.
- [ ] Sesuaikan koordinat geofence absensi.

---

## ⚙️ Environment Variables

### Frontend (`frontend/.env.local`)

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:7777` | URL publik untuk SEO, sitemap, robots |
| `NEXT_PUBLIC_DATA_MODE` | `mock` | `mock` · `api` · `auto` |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Base URL backend (browser) |
| `INTERNAL_API_URL` | — | Base URL backend untuk SSR/ISR (opsional) |
| `BACKEND_API_URL` | — | Rewrite `/api` & `/uploads` via Next.js (opsional) |
| `REVALIDATE_TOKEN` | — | Harus sama dengan token backend |

### Backend (`backend/.env`)

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `4000` | Port API |
| `DATABASE_URL` | kosong | Kosong = PGlite embedded |
| `PGLITE_DIR` | `./.pglite` | Lokasi data PGlite |
| `UPLOADS_DIR` | `./uploads` | Lokasi foto absensi |
| `REDIS_URL` | kosong | Kosong = cache in-memory |
| `JWT_SECRET` | — | Wajib diganti, minimal 16 karakter |
| `JWT_TTL_SECONDS` | `604800` | Umur token |
| `COOKIE_SECURE` | `false` | `true` di produksi HTTPS |
| `CORS_ORIGIN` | `http://localhost:7777` | Origin frontend, pisahkan dengan koma |
| `REVALIDATE_URL` | — | Endpoint revalidasi ISR |
| `REVALIDATE_TOKEN` | — | Token revalidasi |

---

## 🌐 API

### Publik

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/settings` | Profil institusi |
| `GET` | `/api/news` | Daftar berita terbit (search, category, cursor) |
| `GET` | `/api/news/:slug` | Detail berita |
| `GET` | `/api/news/categories` | Daftar kategori |
| `GET` | `/api/achievements` | Daftar prestasi |
| `GET` | `/api/galleries` | Daftar galeri |

### Auth & LMS

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Login admin (rate limit 5/15 menit) |
| `POST` | `/api/teachers/login` | Login guru |
| `POST` | `/api/students/login` | Login siswa |
| `GET` | `/api/courses` | Daftar mapel (role-aware) |
| `POST` | `/api/exams/:id/start` | Mulai ujian + session lock |
| `POST` | `/api/exams/sessions/:id/submit` | Kumpulkan & nilai PG otomatis |
| `POST` | `/api/attendance` | Submit absensi (multipart + foto + GPS) |
| `GET` | `/api/attendance/today` | Absensi hari ini (guru) |
| `GET` | `/api/attendance/export` | Ekspor rekap XLSX (admin) |

### Admin

CRUD berita, prestasi, galeri, akun siswa, pengaturan profil, dan LMS berada di
prefix `/api/admin/*` dan dilindungi cookie JWT HttpOnly.

---

## 🔐 Keamanan

- **JWT HttpOnly** — token tidak dapat dibaca JavaScript; cookie terpisah untuk admin, guru, siswa.
- **Rate limit** — login dibatasi 5 percobaan / 15 menit / IP.
- **Validasi & sanitasi** — Zod di setiap input, `sanitize-html` untuk konten berita.
- **RBAC** — admin > guru > siswa; guru hanya mengelola mapel/ujian miliknya.
- **Anti-cheat ujian** — timer dihitung server, heartbeat, deteksi perpindahan tab,
  session lock satu perangkat, jawaban PG tidak pernah dikirim ke client.
- **Absensi** — validasi magic bytes foto, geofence server-side, akurasi GPS, dan
  batas selisih waktu capture.
- **Header** — Helmet, CSP, `X-Frame-Options`, `X-Content-Type-Options`, referrer policy.

---

## 🧪 Testing & Verifikasi

```bash
# Backend
cd backend
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm test               # vitest — 45 test
npm run smoke          # health, auth guard, 404
npm run db:fresh       # reset + migrate + seed (PGlite)

# Frontend
cd frontend
npm run lint
npm run build
```

Status template ini: **typecheck, lint, 45 unit test, build produksi, dan smoke test lulus.**

---

## ❓ FAQ

<details>
<summary><strong>Apakah frontend bisa jalan tanpa backend?</strong></summary>

Bisa. Mode default `mock` memakai data in-memory. Login ujian/absensi demo tetap
berfungsi. Panel admin dan data lintas pengguna memerlukan backend.
</details>

<details>
<summary><strong>Kenapa aplikasinya kosong?</strong></summary>

Memang disengaja. Template dimulai tanpa berita, prestasi, galeri, program, atau
statistik agar Anda tidak perlu menghapus data contoh. Tambahkan konten dari panel admin.
</details>

<details>
<summary><strong>Apakah harus PostgreSQL dan Redis?</strong></summary>

Tidak. Tanpa `DATABASE_URL`, backend memakai PGlite embedded. Tanpa `REDIS_URL`,
cache otomatis in-memory. Untuk produksi, PostgreSQL + Redis tetap direkomendasikan.
</details>

<details>
<summary><strong>Bagaimana cara mengganti logo?</strong></summary>

Template tidak menyertakan logo. Tambahkan file Anda ke `frontend/public/`, lalu
render di `frontend/components/BrandMark.tsx` atau ganti `BrandMark` dengan `<img>`.
Favicon dapat ditambahkan sebagai `frontend/app/icon.png`.
</details>

<details>
<summary><strong>Di mana mengatur lokasi geofence absensi?</strong></summary>

Ubah `SCHOOL_COORDS` di `frontend/lib/data/teachers.ts` (validasi di client) dan
`SCHOOL_COORDS` di `backend/src/lib/geo.ts` (penegakan di server). Keduanya harus sama.
</details>

<details>
<summary><strong>Apakah data ujian tersimpan permanen?</strong></summary>

Mode `mock` menyimpan sesi di `sessionStorage` browser dan hilang saat tab ditutup.
Mode `api` menyimpan semua data di database backend.
</details>

<details>
<summary><strong>Bisakah dipakai untuk kampus atau lembaga kursus?</strong></summary>

Bisa. Istilah "sekolah", "guru", dan "siswa" dapat diganti di `frontend/lib/site.ts`,
label admin, dan copy komponen. Struktur datanya tidak terikat jenjang tertentu.
</details>

---

## 🗺️ Roadmap

- [x] Website publik + SEO
- [x] Panel admin & CRUD konten
- [x] Ujian online PG/essay + anti-cheat
- [x] Absensi guru + geofence
- [x] Ekspor XLSX
- [ ] Notifikasi email/WhatsApp
- [ ] Import akun massal via CSV
- [ ] Multi-tenant / multi-sekolah
- [ ] PWA & mode offline

---

## 🤝 Kontribusi

1. Fork repositori.
2. Buat branch: `git checkout -b feat/nama-fitur`.
3. Commit dengan pesan jelas: `feat: tambah filter kelas`.
4. Pastikan `npm run lint`, `npm run typecheck`, dan `npm test` lulus.
5. Buka Pull Request.

---

## 📄 Lisensi

Dirilis di bawah [MIT License](LICENSE). Bebas dipakai, diubah, dan didistribusikan
untuk proyek pribadi maupun komersial.

<div align="center">
  <sub>Dibangun dengan Next.js, Fastify, PostgreSQL, dan Tailwind CSS.</sub><br/>
  <sub>Jika template ini membantu, beri ⭐ pada repositori.</sub>
</div>
