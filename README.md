# MyDashboard

Dashboard pribadi berisi rangkuman dan tools pekerjaan. Rencana domain: dash.harpanda.com.

## Menjalankan

```bash
cp .env.example .env   # isi AUTH_USERNAME, AUTH_PASSWORD, AUTH_SECRET
pnpm install
pnpm dev
```

Sesi login berupa cookie bertanda tangan `AUTH_SECRET`, berlaku 30 hari. Mengganti `AUTH_SECRET` mengeluarkan semua sesi.

## Deploy

Berjalan di Bima, compose di `~/deploy/mydashboard`, Traefik melayani https://dash.harpanda.com (POST `/login` dibatasi 5 per menit per IP).

```bash
./install.sh   # docker compose up -d, lalu memasang perintah itstrack
```

Versi build: `cd ~/deploy/mydashboard && docker compose -f docker-compose.prod.yml up -d --build`.

Mode dev membuka kode sumber ke publik lewat alat debug Next.js. Jangan menaruh rahasia di kode, dan kembali ke versi build kalau selesai mengembangkan.

## Data

Tugas, proyek, rekan, catatan, dan tautan disimpan di `data/db.json` (tidak ikut git). Sebelum ada berkas itu, yang tampil adalah data contoh dari `lib/seed.ts`; data contoh bisa dikosongkan dari halaman Pengaturan.

## Monitor Team

Membaca task anggota dari work.javan.id (hanya GET). Token API diisi di Pengaturan dan disimpan terenkripsi (kunci dari `AUTH_SECRET`) di `data/collab-token`; kalau kosong dipakai `COLLAB_PERSONAL_TOKEN` dari environment. "Selesai" dihitung 14 hari terakhir dari project aktif, "segera" berarti tenggat dalam 7 hari. Hasil disimpan 5 menit, tombol Muat ulang mengambil yang baru.

## itstrack

Perintah di host untuk memantau Lotus, SonarQube, dan Sentry (`itstrack help`). `cli/itstrack.mjs` hanya meneruskan permintaan ke `/api/itstrack/*`; API itu hanya menerima permintaan dari `127.0.0.1:6540` dengan key di `data/itstrack-key`. Config diisi di Pengaturan dan disimpan di `data/dashboard.db` (token terenkripsi, kunci dari `AUTH_SECRET`). `itstrack trivy` jalan di host karena memindai folder repo, butuh `trivy` terpasang.

## Warna

Palet ada di `app/palette.css`, dipakai sebagai kelas Tailwind (`bg-plum`, `text-mint-ink`, dan seterusnya).
