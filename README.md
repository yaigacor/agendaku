# Jadwalin — To Do List

Aplikasi pengatur jadwal (To Do List) full-stack untuk Soal 3 (Studi Kasus II) Web Development Assignment GDGoC UNSRI.

## Tech Stack

- **Backend**: Node.js, Express 5 (REST API + static file serving)
- **Penyimpanan**: File JSON (`data/tasks.json`) dengan atomic write & serialisasi write queue
- **Frontend**: HTML5 semantik, CSS responsif, Vanilla JavaScript (ES Modules)

## Fitur

- Tambah tugas baru (judul, tenggat, prioritas, kategori, catatan opsional)
- Daftar tugas dengan filter status (`Semua`, `Aktif`, `Selesai`), prioritas, kategori, pencarian (`/`), dan pengurutan (`Terbaru`, `Tenggat terdekat`, `Prioritas tertinggi`)
- Edit tugas lewat modal dan toggle status selesai
- Hapus satu tugas (dengan opsi **Urungkan** pada toast) atau bersihkan seluruh tugas selesai
- Validasi input di client dan server

## Cara Menjalankan

Pastikan Node.js >= 20 sudah terpasang.

```bash
npm install
npm start
```

Untuk mode development (auto-reload saat file berubah):

```bash
npm run dev
```

Buka `http://localhost:3000` di browser.

Saat pertama kali dijalankan, `data/tasks.json` akan dibuat otomatis dengan beberapa contoh tugas.

## Struktur Proyek

```text
├── server.js               # Entry point HTTP server
├── src/
│   ├── app.js              # Konfigurasi Express, middleware, dan error handler
│   ├── routes/tasks.js     # Route handler REST API /api/tasks
│   ├── store/taskStore.js  # Baca/tulis data/tasks.json
│   └── utils/validation.js # Validasi input create & update
├── public/
│   ├── index.html          # Markup semantik
│   ├── css/style.css       # Styling & layout responsif
│   └── js/
│       ├── api.js          # Fetch wrapper API
│       ├── render.js       # Helper DOM (tanpa innerHTML)
│       └── app.js          # State dan event handler
└── data/                   # Lokasi tasks.json saat runtime
```

## Endpoint API

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/api/health` | Status server |
| `GET` | `/api/tasks` | Ambil daftar tugas (`status`, `priority`, `category`, `q`, `sort`) |
| `GET` | `/api/tasks/:id` | Detail satu tugas |
| `POST` | `/api/tasks` | Tambah tugas baru |
| `PATCH` | `/api/tasks/:id` | Ubah sebagian atau seluruh field tugas |
| `PUT` | `/api/tasks/:id` | Alias update tugas |
| `DELETE` | `/api/tasks/:id` | Hapus satu tugas |
| `DELETE` | `/api/tasks?status=completed` | Hapus semua tugas yang sudah selesai |

## Environment Variable (Opsional)

- `PORT` — port server (default: `3000`)
- `DATA_FILE` — path kustom file penyimpanan JSON (default: `data/tasks.json`)
