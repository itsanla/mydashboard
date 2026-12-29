# MyDashboard

Dashboard pribadi untuk membantu pekerjaan: https://dash.harpanda.com.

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

## Aplikasi Android

`android/` berisi pembungkus WebView untuk dash.harpanda.com, supaya tautan domain itu terbuka di aplikasi.
APK dibangun GitHub Actions: push tag `apk-v<versi>`, hasilnya ada di Releases. Kunci tanda tangan ada di
`~/.config/mydashboard` (jangan hilang); sidik jarinya dipasang di `public/.well-known/assetlinks.json`.
Isi web berubah tidak perlu APK baru.

## Data

Anggota tim yang dipantau disimpan di `data/db.json`, config dan arsip task di `data/dashboard.db` (tidak ikut git).

## Monitor Team

Membaca task anggota dari work.javan.id (hanya GET). Token API diisi di Pengaturan dan disimpan terenkripsi (kunci dari `AUTH_SECRET`) di `data/collab-token`; kalau kosong dipakai `COLLAB_PERSONAL_TOKEN` dari environment. "Segera" berarti tenggat dalam 7 hari. Hasil disimpan 5 menit, tombol Muat ulang mengambil yang baru.

## itstrack

Perintah di host untuk memantau Lotus, SonarQube, dan Sentry (`itstrack help`). `cli/itstrack.mjs` hanya meneruskan permintaan ke `/api/itstrack/*`; API itu hanya menerima permintaan dari `127.0.0.1:6540` dengan key di `data/itstrack-key`. Config diisi di Pengaturan dan disimpan di `data/dashboard.db` (token terenkripsi, kunci dari `AUTH_SECRET`). `itstrack trivy` jalan di host karena memindai folder repo, butuh `trivy` terpasang.

`itstrack lotus init`, `add`, dan `link` dijalankan di dalam folder repo dan **mengubah data di Lotus** (tidak bisa dihapus lewat API, pakai `--dry-run` dulu). Yang dikirim ke server hanya path repo dari remote `origin`. Halaman Lotus menampilkan satu baris per project: skor Lotus, SonarQube, Trivy, Error Tracking, dan GitLab.

## Warna

Palet ada di `app/palette.css`, dipakai sebagai kelas Tailwind (`bg-plum`, `text-mint-ink`, dan seterusnya).
