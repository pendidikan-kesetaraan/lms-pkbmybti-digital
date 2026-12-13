# LMS PKBM YBTI

Aplikasi web **Learning Management System (LMS) PKBM YBTI** untuk Pendidikan Kesetaraan (**Paket A, Paket B, dan Paket C**) yang lengkap, responsif, dan siap pakai dengan 3 role pengguna (**Admin, Guru, Siswa**).

## Fitur Utama

- **3 Role Akses & Autentikasi:**
  - **Admin** — Login dengan Token (default: `admin123`, dapat diganti manual).
  - **Guru** — Login dengan Token (default: `guru123`, akses terbatas khusus kelola materi PDF & Video).
  - **Siswa** — Login dengan Username & Password akun berstatus **Published** oleh Admin (akun *Draft* ditolak otomatis).
- **Dashboard Siswa (2 Menu Utama):**
  - **Profil & Biodata:** 17 field lengkap, foto profil formal, kalkulasi umur otomatis real-time (`... Tahun ... Bulan ... Hari`), dropdown berjenjang Wilayah Indonesia (API `emsifa/api-wilayah-indonesia` + fallback offline), validasi syarat upload kondisional (*Ijazah SD* wajib untuk Paket B/C, *Ijazah SMP* wajib untuk Paket C, *Pas Foto 3x4* wajib), serta **Hover Preview Otomatis & Lightbox**.
  - **Ruang Belajar Siswa:** Statistik Durasi Belajar (PDF & Video), Materi PDF & Video inline modal + timer otomatis, Latihan Soal Umum, dan Ujian Terjadwal (*Belum Dimulai / Sedang Berlangsung / Selesai* + countdown auto-submit).
- **Dashboard Admin (8 Modul Kontrol Penuh):**
  - Monitoring Aktivitas Belajar (grafik & tabel durasi PDF/Video per jenjang)
  - Generator & Publisher Akun Siswa (1–5 akun sekaligus, inline edit, copy kredensial WA)
  - Manajemen Biodata & Dokumen (filter jenjang, edit biodata, hover preview, unduh satuan & massal `.ZIP` via `JSZip`)
  - Rekap & Detail Hasil Ujian/Latihan (ekspor CSV/Excel & cetak)
  - Manajemen Materi PDF & Video (Auto-Converter Google Drive `/view` → `/preview` & YouTube → `/embed/`)
  - Manajemen Soal & Ujian 2 Mode (Mode 1 Copy-Paste Bulk Parser & Mode 2 Split-Screen PDF + LJK Digital)
  - Pengaturan Token Akses Admin & Guru
  - Website Customizer / CMS Real-Time (judul, label menu, logo, palet warna, background per halaman + opacity/blur, galeri, & reset default)
- **Dashboard Guru:** Akses bersih khusus pengelolaan materi PDF & Video via link.

## Tech Stack

- **Frontend:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 (3D Emboss / Soft Neumorphism + Glassmorphism + Stop-Motion Animations)
- **Icons & Utilities:** Lucide React, JSZip
- **Storage Layer:** Service layer terabstraksi berbasis `LocalStorage` + `IndexedDB` (siap dihubungkan ke Supabase/Firebase)

## Cara Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

## Akun Demo Awal (Seed Data)

| Role | Kredensial | Keterangan |
| :--- | :--- | :--- |
| **Admin** | Token: `admin123` | Kontrol penuh 8 modul |
| **Guru** | Token: `guru123` | Khusus kelola materi PDF & Video |
| **Siswa Paket A** | `siswa_a1` / `paketa123` | Akun Published |
| **Siswa Paket B** | `siswa_b1` / `paketb123` | Akun Published |
| **Siswa Paket C** | `siswa_c1` / `paketc123` | Akun Published (dengan Ujian PDF+LJK aktif) |
| **Siswa Draft** | `siswa_draft1` / `draft123` | Ditolak login sampai di-Publish oleh Admin |
