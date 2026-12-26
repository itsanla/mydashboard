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
cd ~/deploy/mydashboard
docker compose up -d                                        # mode dev: hot reload dari folder ini
docker compose -f docker-compose.prod.yml up -d --build     # versi build
```

Mode dev membuka kode sumber ke publik lewat alat debug Next.js. Jangan menaruh rahasia di kode, dan kembali ke versi build kalau selesai mengembangkan.
