---
name: style
description: Periksa dan haluskan layar yang berubah di browser nyata dengan Playwright MCP dan impeccable
argument-hint: "[ID fase, mis. F2]"
---

Haluskan tampilan **$ARGUMENTS**. Fakta, cakupan, dan arah desain tidak berubah.

1. Baca `DESIGN.md`, `.claude/rules/frontend.md`, dan rencana fase bila ada. Daftar layar yang berubah.
2. Jalankan `pnpm build` lalu `pnpm start` di latar, dan buka `http://localhost:3000` dengan Playwright MCP.
3. Periksa tiap layar. Pakai snapshot dulu; screenshot hanya untuk menilai tampilan, setelah animasi tenang.
   - Lebar 360, 768, 1440, dan 1920; tema light dan dark; ID dan EN. Mode system cukup sekali.
   - Keyboard saja, reduced motion, dan JS mati.
   - Error console, pelanggaran CSP, dan permintaan yang gagal.
4. Jalankan `impeccable` dengan `audit` pada layar yang berubah, lalu `polish` pada yang terlemah. Untuk beranda, tambah `critique`.
5. Perbaiki temuan nyata sekaligus, lewat token dan komponen bersama. Cek ulang layar yang terdampak. Paling banyak dua putaran.
6. Jalankan ulang gate dari `delivery.md`. Tutup browser, hentikan server yang Anda jalankan, dan hapus screenshot sementara.

Jika suatu alat tidak tersedia, katakan, lalu sebutkan yang tidak terverifikasi.

Balas paling banyak 10 baris: layar yang dicek, yang membaik, yang tersisa, dan yang perlu dinilai mata pemilik. Jika dipanggil `/build`, lanjutkan langkahnya; jika tidak, tutup dengan **Langkah Anda sekarang**.
