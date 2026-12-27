# Roadmap Portofolio

Satu fase dalam satu waktu, dimulai dengan `/draft <ID>`. Rencana rinci tiap fase ada di `docs/plans/<ID>.md` selama fase itu berjalan. Aturan umum ada di `CLAUDE.md` dan tidak diulang di sini.

## Status

| ID | Fase | Status |
| --- | --- | --- |
| F1 | Arah dan sistem desain | Belum |
| F2 | Beranda dan motion | Belum |
| F3 | Halaman lain | Belum |
| F4 | Sinkron CV | Belum |
| F5 | Cloudflare | Belum |
| F6 | SEO, performa, keamanan | Belum |
| F7 | Rilis | Belum |

## Audit terhadap aturan baru (2026-12-27)

"Diuji hari ini" berarti dijalankan pada tanggal audit. Angka November berasal dari UI yang sama, tetapi belum diukur ulang.

| Aturan | Status | Bukti | Fase |
| --- | --- | --- | --- |
| Workflow tunggal | Sudah | `.claude/`, `.githooks/`, dan roadmap ini menggantikan plan lama | - |
| Arah desain baru, setara Awwwards | Belum | UI dan `DESIGN.md` masih memakai arah lama | F1, F2 |
| WCAG 2.2 AA | Kurang | 0 pelanggaran axe pada 7 November, tetapi hanya beranda dan Kripiku; UI baru perlu diuji dari awal | F2, F3 |
| Responsif 360-1920px | Kurang | 0 overflow pada 7 November di dua halaman yang sama | F2, F3 |
| Tema light/dark/system | Sudah | `src/lib/theme.ts`, tersimpan dan dipasang sebelum paint | - |
| Bahasa ID/EN | Sudah | Tipe `L10n`; hreflang timbal balik lolos `pnpm check`, diuji hari ini | - |
| Hanya GSAP + Lenis | Sudah | `package.json`, tanpa library animasi lain | - |
| Reduced motion dan tanpa JS | Sudah | `gsap.matchMedia` di semua island; diuji di browser pada 7 November | - |
| Lighthouse mobile ≥ 85 | Sudah | 88 sampai 89,5 di Vercel pada 7 November; target 90+ belum tercapai | F6 |
| LCP < 2.5s | Kurang | Kripiku 2,67 s di Vercel pada 7 November; halaman lain lolos | F3, F6 |
| CLS < 0.1 | Sudah | 0 pada 7 November | - |
| INP < 200ms | Kurang | Lokal, CPU 4x: 176 sampai 200 ms setelah hidrasi, 416 sampai 616 ms saat hidrasi masih berjalan | F2, F6 |
| Tanpa kode mati | Sudah | knip bersih, diuji hari ini | - |
| Struktur konsisten | Kurang | Rapi secara umum, tetapi `globals.css` 1.314 baris memuat gaya semua section | F1, F2 |
| Security header ketat | Kurang | CSP `default-src 'none'`, HSTS, dan lainnya aktif; `script-src` masih `'unsafe-inline'` (Keputusan 4) | F5, F6 |
| Tanpa secret atau nomor telepon di HTML | Sudah | `pnpm check` lolos, diuji hari ini | - |
| Dependensi aman | Sudah | `pnpm audit --prod` tanpa temuan, diuji hari ini | - |
| Fakta posisi terbaru | Belum | Ada di `PRODUCT.md`; belum ada di situs, JSON-LD, README, dan CV | F2, F4, F6 |
| Hosting Cloudflare | Belum | Header dan redirect masih bergantung pada server Next.js | F5 |

Lint, typecheck, build (semua halaman SSG), dan `pnpm check` lolos pada tanggal audit.

## F1: Arah dan sistem desain
**Tujuan:** satu arah visual yang dipilih pemilik, tertulis sebagai sistem yang bisa langsung dibangun.
- Dua sampai tiga arah yang benar-benar berbeda, masing-masing dengan contoh viewport pertama dan satu interaksi khas. Pemilik memilih satu.
- Tentukan warna, tipografi, bentuk, grid, perlakuan foto, tampilan proyek tanpa screenshot, bahasa motion, dan nasib loader, kursor, serta transisi halaman.

**Selesai jika:**
- Arah dipilih pemilik dan tercatat di Keputusan.
- `DESIGN.md` ditulis ulang tanpa status "tidak mengikat"; aturan lama tidak tersisa di dokumen atau komentar kode, dan pengecualian font di `.impeccable/critique/ignore.md` sudah ditinjau.
- Kontras semua pasangan token dihitung untuk kedua tema.
- Font dan efek utama punya perkiraan biaya terhadap batas performa.

## F2: Beranda dan motion
**Tujuan:** beranda baru yang membuat recruiter menemukan peran, bukti, ketersediaan, CV, dan kontak dalam hitungan detik.
- Token dan gaya dasar baru, shell (nav, footer, tema, bahasa), semua section beranda, dan motion.
- Masukkan SEVIMA, Solveit, dan ketersediaan ke `src/content`. `scripts/profile/build.mjs` membaca `experience[0]` dan `[1]`, jadi ubah bersama dan tinjau README hasilnya.

**Selesai jika:**
- Matriks `/style` bersih di beranda: 360, 768, 1440, 1920, dua tema, dua bahasa, keyboard, reduced motion, tanpa JS.
- 0 pelanggaran axe dan 0 pelanggaran CSP.
- Skor Lighthouse lokal tidak lebih rendah dari UI lama yang diukur di sesi yang sama.
- Kode dan token beranda lama sudah dihapus.

## F3: Halaman lain
**Tujuan:** Tentang, lima studi kasus, 404, dan gambar OG memakai sistem baru.

**Selesai jika:**
- Kriteria F2 terpenuhi untuk Tentang, satu studi kasus dengan konten terpanjang, dan 404; studi kasus lain bebas overflow.
- LCP Kripiku lokal lebih baik dari UI lama.
- Tidak ada komponen, gaya, atau aset dari desain lama yang tersisa.

## F4: Sinkron CV
**Tujuan:** situs, CV, dan profil menyebut fakta yang sama.
- Pemilik menyediakan sumber CV yang bisa diedit, atau menyetujui pembuatan ulang.
- Tambahkan SEVIMA dan ketersediaan. Putuskan apakah Govind masuk daftar proyek CV, dan apakah nomor telepon tetap ada (Keputusan 3).
- Tinjau klaim "2,5+ tahun" bersama pemilik, di semua tempat sekaligus.

**Selesai jika:** setiap jabatan, periode, dan angka cocok antara CV, `src/content`, dan profil; teks PDF bisa disalin; pemilik sudah membaca versi akhirnya.

## F5: Cloudflare
**Tujuan:** hosting pindah dari Vercel ke Cloudflare Workers paket Free, tanpa biaya sama sekali.
- Uji dulu dalam percobaan kecil: ekspor statis Next.js dengan `[locale]`, gambar OG, `llms.txt`, dan 404 global.
- `headers()` dan `redirects()` tidak didukung ekspor statis. Header pindah ke `_headers`; pilihan bahasa di `/` memakai Worker kecil, yang harus mengirim security header sendiri karena `_headers` tidak berlaku untuk responsnya.
- Hitung hash skrip inline setelah ekspor, untuk melihat apakah `'unsafe-inline'` bisa dilepas (batas 100 aturan dan 2.000 karakter per baris di `_headers`).
- URL situs berasal dari `NEXT_PUBLIC_SITE_URL`; hapus ketergantungan pada variabel Vercel, `.vercelignore`, dan penyebutan Vercel di dokumen.

**Selesai jika:**
- Pendaftaran tidak meminta kartu pembayaran. Jika diminta, berhenti dan tanya pemilik.
- Hanya `/` yang menjalankan Worker, sehingga halaman lain memakai aset statis yang gratis tanpa batas.
- Semua header, redirect bahasa, cache foto, `noindex` CV, dan 404 terbukti lewat `curl` di URL Cloudflare.
- Vercel dilepas hanya setelah semuanya lolos dan pemilik setuju.

## F6: SEO, performa, keamanan
**Tujuan:** batas di `CLAUDE.md` terbukti di URL produksi.
- JSON-LD memuat pekerjaan saat ini; metadata, sitemap, dan `llms.txt` memakai fakta baru.
- Kata kunci, semuanya dari profil: nama dan peran; Software Engineer, Backend Developer, dan Full-Stack Web Developer di Surabaya, Jawa Timur; Laravel, Next.js, MySQL, PostgreSQL, REST API, RBAC; nama kelima proyek.
- Perbarui dependensi yang tertinggal.

**Selesai jika:**
- Lighthouse mobile, median 5 run di `/id`, `/en`, `/id/about`, dan Kripiku: performa ≥ 85 (target 90+), kategori lain ≥ 95, LCP < 2.5s, CLS < 0.1.
- INP < 200ms untuk menu, tema, dan interaksi utama pada CPU 4x.
- Anggaran terpenuhi: JS kritis ≤ 145 KB gzip, chunk motion ≤ 70 KB gzip, font yang di-preload ≤ 100 KB, foto hero 828w AVIF ≤ 90 KB, foto 1600w AVIF ≤ 220 KB.
- Validator schema.org tanpa error, `pnpm audit --prod` dan knip bersih.

## F7: Rilis
**Tujuan:** situs terbit dan siap dikirim ke recruiter.
- Periksa semua tautan keluar, termasuk domain Govind (DNS, sertifikat, dan isi halamannya).
- Pemilik membaca seluruh teks ID dan EN serta mencoba situs di ponsel sungguhan.

**Selesai jika:** pemilik menyetujui rilis; URL produksi lolos gate, header, dan matriks `/style` singkat; tautan situs di README, GitHub, dan LinkedIn mengarah ke URL baru.

## Keputusan

Nomor lama dipertahankan karena dirujuk dari kode. Hanya pemilik yang menerima atau mengubah keputusan. Nomor yang tidak ada sudah tidak berlaku.

| No | Keputusan |
| --- | --- |
| 2 | Tujuh foto digrading, lima terbit. `foto-2` dan `foto-5` tidak pernah terbit atau di-commit |
| 3 | CV terbit apa adanya, termasuk nomor telepon di dalam PDF, dengan `noindex`. Ditinjau lagi di F4 |
| 4 | CSP tetap untuk SSG, tanpa nonce. Uji SRI pada 2026-11-06 gagal: `experimental.sri` tidak mencakup skrip inline, sehingga hidrasi terblokir, dan hash per halaman tidak bisa dipasang lewat `headers()`. Karena itu `script-src` memakai `'unsafe-inline'`; directive lain tetap ketat. Ditinjau lagi di F5 |
| 5 | Subdomain gratis dari hosting untuk rilis awal. HSTS tanpa `includeSubDomains` dan `preload` sampai memakai domain sendiri. Tautan situs Govind tetap ditampilkan, ditegaskan lagi pada 2026-12-27 |
| 6 | Lima studi kasus, termasuk SIRADJU; ReMot cukup satu baris di Penghargaan. Teks fungsional boleh di luar profil bila tanpa fakta baru. Teks Inggris memakai kalimat CV bila ada, dan ditinjau pemilik sebelum rilis |
| 12 | Aturan visual lama tidak mengikat; arah baru diputuskan di F1 (2026-12-27) |
| 13 | Cloudflare menggantikan Vercel, dengan syarat gratis 100% (2026-12-27) |
| 14 | Agent berhenti sebelum commit. Commit dan push hanya bila diminta (2026-12-27) |

## Catatan sesi

- Lighthouse butuh minimal 5 run; TBT bimodal, sehingga 3 run menyesatkan.
- Sudah dicoba dan tidak membantu performa: `content-visibility`, `experimental.inlineCss`, webpack, prefetch berbasis niat, dan `Suspense` per section.
- INP terburuk terjadi pada tap pertama saat hidrasi masih berjalan. Ukur pada muat baru, bukan setelah halaman hangat.
