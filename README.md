# Oorder — Menu Makanan (Fullstack)

Oorder adalah sistem **self-ordering** untuk restoran/kafe: pelanggan memindai QR meja, memesan dari menu, checkout (bayar di kasir atau transfer bank), lalu memantau pesanan lewat halaman tracking. Admin mengelola menu, pesanan, verifikasi pembayaran, analitik penjualan, serta logo dan tema brand.

Proyek ini menggabungkan backend Express + TypeScript + MySQL dan frontend Next.js dalam satu folder. **Tidak ada Midtrans/Snap**; seluruh alur checkout mengikuti backend (guest session → cart → checkout → tracking → upload bukti bayar).

## Struktur folder

```
menu_makanan/
├── backend/                  # REST API Express + TypeScript + Better Auth
│   ├── src/                  # routes, controllers, services, validators
│   ├── docs/API.md           # dokumentasi endpoint
│   ├── docs/DATABASE.md      # kontrak skema database
│   └── .env.example          # contoh konfigurasi backend
├── database/
│   └── menu_makanan.sql      # schema + seed (import ke phpMyAdmin)
├── frontend/
│   └── web/                  # Next.js App Router (customer + admin)
│       ├── app/order/        # halaman pelanggan & tracking
│       ├── app/admin/        # dashboard, menu, orders, settings
│       └── public/menu/      # gambar menu contoh
├── scripts/dev.js            # menjalankan backend + frontend sekaligus
└── package.json
```

## Prasyarat

- Node.js 20+ dan npm
- MySQL 8 atau MariaDB yang berjalan (mis. XAMPP/Laragon)
- phpMyAdmin (opsional; bisa juga lewat CLI `mysql`)

## 1. Import database lewat phpMyAdmin

1. Buka phpMyAdmin.
2. Pilih tab **Import**, pilih file `database/menu_makanan.sql`, lalu klik **Go/Import**.
   - File membuat database `oorder` (jika belum ada), semua tabel, index unik, dan data contoh. Tidak perlu memilih database terlebih dahulu.
   - Jika server menolak `CREATE DATABASE`, buat database `oorder` (collation `utf8mb4_unicode_ci`) dulu, pilih database itu, lalu import ulang.
3. Isi seed:
   - 8 menu contoh (food/snack/drink) dengan gambar `/menu/*.png`.
   - 2 meja demo beserta token QR:
     - Meja A1 → `MEJA-A1-DEMO-TOKEN-2026` → `http://localhost:3000/order?qr=MEJA-A1-DEMO-TOKEN-2026`
     - Meja A2 → `MEJA-A2-DEMO-TOKEN-2026` → `http://localhost:3000/order?qr=MEJA-A2-DEMO-TOKEN-2026`
   - Tema default `emerald` di tabel `settings`.
   - **Tidak ada akun admin di SQL** (password di-hash Better Auth); buat lewat langkah 4.

Alternatif CLI:

```bash
mysql -u root -p < database/menu_makanan.sql
```

## 2. Konfigurasi environment

### Backend (`backend/.env`)

File `backend/.env` sudah tersedia dengan `AUTH_SECRET` acak dan pengaturan lokal. Sesuaikan kredensial MySQL bila perlu (contoh default untuk XAMPP: user `root`, password kosong):

```dotenv
NODE_ENV=development
PORT=3001
BASE_URL=http://localhost:3001
FRONTEND_ORIGINS=http://localhost:3000
TRUSTED_ORIGINS=http://localhost:3000,http://localhost:3001

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=oorder

AUTH_SECRET=ganti-dengan-string-acak-minimal-32-karakter
ADMIN_EMAIL=admin@oorder.local
UPLOAD_DIR=uploads/payment-proofs
MAX_UPLOAD_BYTES=5242880
GUEST_SESSION_HOURS=12
```

Jika `.env` belum ada, salin dari `backend/.env.example`. Jangan bagikan/commit `.env` karena berisi secret.

### Frontend (`frontend/web/.env`)

```dotenv
NEXT_PUBLIC_API_URL="http://localhost:3001"
```

## 3. Install dependency (jika perlu)

Dependency sudah terpasang di folder ini. Jika memindahkan proyek atau setelah menghapus `node_modules`:

```bash
npm install --prefix backend
npm install --prefix frontend
```

Jika muncul `Permission denied` pada `tsx` di Linux/macOS:

```bash
chmod +x backend/node_modules/.bin/*
```

## 4. Buat akun admin

Jalankan sekali dari folder `backend` dengan password sementara minimal 12 karakter. Email diambil dari `ADMIN_EMAIL` di `.env`:

```bash
cd backend
BOOTSTRAP_ADMIN_PASSWORD="PasswordKuat123!" npm run admin:create
cd ..
```

PowerShell (Windows):

```powershell
cd backend
$env:BOOTSTRAP_ADMIN_PASSWORD = "PasswordKuat123!"
npm run admin:create
Remove-Item Env:BOOTSTRAP_ADMIN_PASSWORD
cd ..
```

Atau dari root: `BOOTSTRAP_ADMIN_PASSWORD="PasswordKuat123!" npm run admin:create`.

## 5. Jalankan aplikasi

Dari root `menu_makanan`:

```bash
npm run dev
```

- Backend API: `http://localhost:3001` (health check `GET /health`)
- Frontend pelanggan: `http://localhost:3000/order?qr=MEJA-A1-DEMO-TOKEN-2026`
- Admin login: `http://localhost:3000/admin/login` (gunakan email & password dari langkah 4)
- Dashboard admin: `http://localhost:3000/admin/dashboard`

Bisa juga dijalankan terpisah: `npm run dev:backend` dan `npm run dev:frontend`.

## Alur pemesanan

1. **Pelanggan** membuka `/order?qr=<token meja>` (atau menempel token di halaman `/order`). Frontend memanggil `POST /api/guest/session`, menyimpan `guestToken`, lalu semua operasi cart/checkout memakai header `Authorization: Bearer <guestToken>`.
2. Pelanggan memilih menu (`GET /api/menu`), mengubah isi keranjang (`/api/cart`, `/api/cart/items`), lalu checkout (`POST /api/checkout`) dengan `paymentMethod` **cash** atau **transfer** dan `idempotencyKey` unik.
3. Frontend diarahkan ke `/order/<trackingToken>`:
   - **Transfer**: status `pending_payment`; pelanggan mengunggah bukti (`POST /api/payments/proof`, multipart `trackingToken` + `proof` JPG/PNG/PDF ≤ 5 MB). Admin memverifikasi atau menolak di halaman Orders; bila ditolak pelanggan bisa mengunggah ulang.
   - **Cash**: order langsung `confirmed`; pelanggan membayar tunai di kasir dan admin menandai uang diterima sebelum menyelesaikan pesanan.
4. Admin memproses status: `confirmed → preparing → ready → completed` (atau `cancelled` sebelum siap). Pelanggan melihat status terbaru otomatis di halaman tracking.

## Fitur admin

- **Dashboard Analytics** (`GET /api/analytics?range=today|7d|30d|90d`): KPI pendapatan/order/AOV/item, grafik penjualan harian & per jam, pipeline status, kategori, best seller, order terbaru, ekspor CSV.
- **Menu Management**: tambah/edit/hapus (soft-disable) menu dan toggle ketersediaan (`/api/admin/menu`).
- **Orders**: daftar order terbaru, verifikasi/tolak bukti transfer (lihat bukti), tandai uang tunai diterima, ubah status, batalkan order.
- **Settings**: logo brand (diunggah sebagai data URL, fallback wordmark Oorder) dan tema warna (`emerald`, `blue`, `violet`, `amber`, `rose`, `slate`), plus generator QR meja.

## Endpoint utama

| Area | Endpoint |
|---|---|
| Menu publik | `GET /api/menu`, `GET /api/menu/:id` |
| Sesi & cart pelanggan | `POST /api/guest/session`, `GET /api/cart`, `POST/PATCH/DELETE /api/cart/items` |
| Checkout & tracking | `POST /api/checkout`, `GET /api/orders/:trackingToken`, `POST /api/payments/proof` |
| Analytics (admin) | `GET /api/analytics?range=...` |
| Settings | `GET /api/settings` (publik), `PUT /api/settings/theme`, `PUT/DELETE /api/settings/logo` (admin) |
| Admin | `/api/admin/dashboard`, `/api/admin/menu`, `/api/admin/orders`, `/api/admin/payments`, `/api/admin/tables` |
| Auth | `/api/auth/*` (Better Auth) |

Detail lengkap ada di `backend/docs/API.md` dan `backend/docs/DATABASE.md`.

## Build & verifikasi

```bash
npm run build                              # build backend (tsc) + frontend (next build)
npm test --prefix backend                  # unit test aturan status & token tracking
npm run check-types --prefix frontend/web  # typecheck frontend
```

## Troubleshooting

- **`Access denied for user 'root'@'localhost'`**: sesuaikan `DB_USER`/`DB_PASSWORD` di `backend/.env` dengan MySQL Anda, atau pastikan MySQL berjalan di `DB_HOST:DB_PORT`.
- **Startup gagal dengan `Database schema mismatch`**: import ulang `database/menu_makanan.sql` ke database `oorder` (backend tidak membuat tabel otomatis).
- **CORS/origin ditolak**: pastikan `FRONTEND_ORIGINS` berisi origin frontend (default `http://localhost:3000`) dan `TRUSTED_ORIGINS` mencakup origin tersebut.
- **Gambar menu tidak tampil**: pastikan file di `frontend/web/public/menu/` ada; URL gambar seed berupa path relatif `/menu/...`.
- **`tsx: Permission denied`**: jalankan `chmod +x backend/node_modules/.bin/*` (atau install ulang dependency).
