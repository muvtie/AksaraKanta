# AksaraKanta

**Platform Skrining Dini Multimodal (Non-Klinis) & Ruang Baca Adaptif Ramah Disleksia–Disgrafia Bahasa Indonesia untuk Siswa SD Kelas 1–3**

Dibangun untuk **Hackvidia — Arkavidia 11.0 (HMIF ITB)**
Tema: *Human-Centered Engineering in the AI Era* (Subtema: *AI for Learning & Self-Growth*).

---

## Ringkasan & Arsitektur Sistem

AksaraKanta menggabungkan **persepsi AI multimodal** dengan **mesin pedagogis deterministik bebas halusinasi** agar guru SD dan orang tua dapat mengenali hambatan baca-tulis sejak dini sekaligus memberikan akomodasi harian sesuai **Permendikbudristek No. 48 Tahun 2023**.

```text
[1. Skrining Tulisan]          [2. Skrining Suara]
Vision AI / Simulasi SVG       Web Audio RMS (>600ms) + Verbatim STT
        │                                     │
        ▼                                     ▼
        └──────────► [Engine Deterministik] ◄─┘
          • syllabifier.ts     (Fonotaktik KBBI: ng/ny/sy/kh, diftong vs hiatus)
          • readingAnalyzer.ts (Needleman-Wunsch alignment, WPM, transposisi)
          • riskEngine.ts      (Skor komposit & matriks Permendikbudristek 48/2023)
                         │
          ┌──────────────┴──────────────┐
          ▼                             ▼
[3. Pembaca Adaptif]           [4. Dasbor Guru & Orang Tua]
• Suku kata berwarna KBBI      • KPI Kelas 2B SDN Harapan Nusantara
• Penanda huruf b/d & p/q      • Pelacak checkbox akomodasi (localStorage)
• Reading Ruler & TTS 0.7x     • Ekspor PDF Laporan Orang Tua & Psikolog
```

### Rantai Ketahanan Layanan AI (3-Tier Graceful Fallback)
1. **Serverless Proxy Aman (`/api/analyze-handwriting` & `/api/transcribe-verbatim`)** memakai `process.env.GEMINI_API_KEY` di sisi server sehingga kunci API tidak terekspos ke bundle peramban.
2. **Fallback Lokal (`VITE_GEMINI_API_KEY`)** untuk pengujian cepat di pengembangan lokal tanpa runtime serverless.
3. **Fallback Simulasi Terkurasi & Web Speech API (`id-ID`)** otomatis aktif ketika offline, tanpa API key, atau saat terkena *rate limit* — menjamin demo panggung berjalan 100% stabil.

---

## Tampilan Ramah Anak & Fitur Baru

Seluruh antarmuka dirombak agar terasa hangat dan bersahabat bagi anak, orang tua, dan guru, tanpa menghilangkan satu pun fitur di atas.

- **Kanta si burung hantu**: maskot pemandu di setiap halaman, lengkap dengan tombol **Dengarkan Petunjuk** (suara id-ID) sehingga anak tidak harus membaca instruksi panjang.
- **Mode Layar Anak**: tampilan layar penuh di Skrining Suara dengan huruf besar, tombol rekam raksasa, dan tanpa angka skor agar anak tidak merasa sedang diuji.
- **Perjalanan Belajar**: pelacak progres 4 langkah dengan bintang di Beranda, serta tanda centang pada menu untuk langkah yang sudah selesai.
- **Pelacak latihan kata sulit**: di Pembaca Adaptif, setiap kata sulit yang sudah dilatih ditandai dan dihitung.
- **Apresiasi & konfeti**: pesan semangat setiap kali hasil skrining disimpan.
- **Pengatur ukuran teks (A- / A+)** untuk seluruh aplikasi, tersimpan di perangkat.
- **Desain ramah disleksia**: font Lexend, latar krem anti-silau, tanpa huruf miring, tombol besar (≥44px) dengan warna khas per langkah.

---

## Cara Menjalankan Secara Lokal

Prasyarat: **Node.js >= 18** dan **npm**.

```bash
cd aksarakanta-prototype
npm install

# Opsional: salin .env.example menjadi .env bila ingin mengaktifkan Live Gemini API
cp .env.example .env

npm run dev
```

Buka `http://localhost:5173` di peramban. Gunakan tombol **"Mode Demo Juri"** di pojok kanan atas navbar untuk melompat 1-klik mengikuti skenario *walkthrough* 5 menit **Kasus Budi (Kelas 2 SD)**.

---

## Pengujian Unit & Build Produksi

```bash
# Menjalankan seluruh unit test engine deterministik, layanan AI, store, & komponen UI
npm test

# Kompilasi ketat TypeScript (src/ + api/) dan bundling produksi Vite
npm run build
```

---

## Cara Deploy ke Vercel

1. Hubungkan repositori/folder `aksarakanta-prototype` ke proyek baru di **Vercel** (Framework Preset: **Vite**).
2. Pada menu **Project Settings → Environment Variables**, tambahkan:
   - `GEMINI_API_KEY` = `<kunci_google_ai_studio_anda>` *(dipakai oleh fungsi serverless `api/*.ts`, aman di sisi server)*.
3. Klik **Deploy**. Konfigurasi `vercel.json` secara otomatis mengarahkan `/api/*` ke Serverless Functions dan rute lainnya ke SPA React.

---

## Batas Etis Penggunaan

> *Instrumen Skrining Awal Pedagogis & Akomodasi Belajar — Bukan Diagnosis Medis Pengganti Psikolog/Dokter.*
