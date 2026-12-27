---
paths:
  - "src/**"
  - "scripts/**"
  - "next.config.ts"
  - "package.json"
---

# Kode, struktur, dan keamanan

```text
src/app/[locale]/      rute: beranda, about, projects/[slug], metadata per bahasa
src/app/               file global: sitemap, robots, llms.txt, ikon, global-not-found
src/sections/          section per halaman (home, about, project); Server Component
src/components/shell/  nav, footer, loader, transisi, tema, bahasa, kursor
src/components/motion/ island GSAP; client dan di-lazy-load
src/components/ui/     komponen kecil yang dipakai bersama
src/content/           data bertipe dwibahasa
src/lib/               i18n, seo, json-ld, tema, setup GSAP
scripts/               grading foto, pemeriksaan rilis, generator README
assets/                foto asli dan font untuk gambar OG; tidak disajikan
```

- File dan folder kebab-case; komponen dan tipe PascalCase; token CSS kebab-case.
- Server Component secara default; `"use client"` hanya untuk island interaktif. Semua rute SSG.
- Kerjakan kebutuhan hari ini. Ekstrak saat ada pemakai kedua yang berubah bersama. Tanpa folder `utils` atau `common`, dan tanpa file `-new` atau `-old`.
- Dependensi baru butuh alasan tertulis di rencana fase. `next-intl`, `next-themes`, state manager, dan library ikon atau animasi lain tidak dipakai.
- `typescript` sengaja menunjuk TS 6 untuk `typescript-eslint`; `tsc` berasal dari `@typescript/native` (TS 7).
- Next.js: baca `node_modules/next/dist/docs/` sebelum memakai API.
- Komentar menjelaskan alasan, bukan isi kode.

## Keamanan
- Security header ada di `next.config.ts`. Perubahan CSP harus nol pelanggaran di console, dan tidak boleh lebih longgar tanpa keputusan pemilik.
- `dangerouslySetInnerHTML` hanya untuk skrip tema, loader, dan JSON-LD yang di-escape. Tautan luar memakai `rel="noopener noreferrer"`.
- Tanpa secret di client dan tanpa skrip pihak ketiga.

## Tanpa sisa
Sebelum selesai, cari di diff: export, prop, token, aset, dan dependensi yang tidak terpakai; kode yang dikomentari, output debug, file yang sudah diganti, dan folder kosong. Hapus jalur lama pada perubahan yang sama.
