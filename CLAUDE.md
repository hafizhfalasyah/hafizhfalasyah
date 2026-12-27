# Portofolio Hafizh Falasyah

Website portofolio statis dwibahasa. Next.js 16 App Router (SSG), TypeScript strict, Tailwind CSS 4, GSAP, Lenis, pnpm. Tanpa backend, CMS, dan analytics pihak ketiga. Repo ini publik.

## Sumber kebenaran
Permintaan pemilik > file ini > keputusan di `docs/plan.md` > rencana fase yang disetujui > kode yang ada.
- Fakta: `docs/Profil Lengkap*.md` (hanya lokal), lalu CV di `public/cv/`.
- Produk: `PRODUCT.md`. Visual: `DESIGN.md`. Roadmap, status, dan audit: `docs/plan.md`.
- `.impeccable/` adalah data skill, bukan aturan atau alur kerja.

## Alur kerja
Satu fase dalam satu waktu: `/draft F1` → persetujuan pemilik → `/build F1` (menjalankan `/style` untuk UI dan `/check`) → `/save F1`. Bug: `/fix <gejala>`.
- Tanpa rencana yang disetujui, jangan menulis kode aplikasi, kecuali lewat `/fix` atau permintaan langsung yang kecil.
- Commit dan push hanya bila diminta: `/save` untuk commit, `/save push` untuk commit lalu push ke `staging` dan `main`.
- Jika pemilik meminta dengan kalimat biasa, ikuti skill yang sesuai di `.claude/skills/`.
- Kerjakan hanya fase yang aktif. Temuan lain dilaporkan satu baris.

## Aturan permanen
1. **Desain.** Aturan visual lama (chroma 0, radius 0, Mona Sans) tidak mengikat. Arah baru diputuskan di F1, dan sejak itu `DESIGN.md` mengikat. Kualitas setara situs pemenang Awwwards, tidak terlihat sebagai AI slop.
2. **Jangkauan.** WCAG 2.2 AA, responsif 360 sampai 1920px, tema light/dark/system, bahasa ID/EN.
3. **Motion.** Hanya GSAP dan Lenis. Hormati reduced motion. Konten terbaca tanpa JS.
4. **Performa.** Lighthouse mobile ≥ 85 (target 90+), LCP < 2.5s, CLS < 0.1, INP < 200ms. Jika sebuah efek melanggar batas ini, efeknya yang dikurangi.
5. **Kode.** Struktur dan nama konsisten. Tanpa over-engineering. Tanpa kode, file, folder, atau dependensi mati.
6. **Keamanan dan privasi.** Security header tetap ketat. Tanpa secret atau nomor telepon di HTML. Tanpa informasi internal perusahaan.
7. **Fakta.** Hanya dari profil atau CV. Jangan mengarang metrik atau testimoni.
8. **Commit.** Format `(type) pesan` dalam bahasa Inggris, tanpa atribusi AI.

Rincian ada di `.claude/rules/`: `delivery.md` selalu dimuat; `frontend.md`, `content.md`, dan `code.md` dimuat saat file terkait dibuka.

## Perintah
- `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint`, `pnpm typecheck`
- `pnpm check`: pemeriksaan rilis atas hasil build (privasi, metadata, hreflang, sitemap, heading, JSON-LD)
- `pnpm photos`: grading foto dari `assets/photos/source` ke `public/photos`
- `pnpm readme`: membangun `README.md` profil GitHub dan kartunya

## Hemat token
- Baca hanya file yang disebut fase atau rencana dan kode yang akan diubah. Cari dulu, lalu baca bagian yang relevan.
- Lint dan typecheck saat iterasi; gate penuh sekali di akhir.
- Jangan menempelkan isi file atau output panjang ke balasan. `/clear` di antara fase.

## Bahasa dan laporan
Dokumen dan balasan dalam bahasa Indonesia; kode dan commit dalam bahasa Inggris. Komentar kode mengikuti bahasa file yang ada.

Setiap balasan yang menyelesaikan, menghentikan, atau menunggu sesuatu ditutup dengan **Langkah Anda sekarang**: satu baris status, langkah berurutan dengan perintah siap salin, lalu keputusan yang menunggu beserta saran jawabannya. Sebut hanya langkah yang benar-benar perlu.
