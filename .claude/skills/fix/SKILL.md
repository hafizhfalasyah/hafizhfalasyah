---
name: fix
description: Perbaiki satu bug pada akar masalahnya, lalu berhenti sebelum commit
argument-hint: "[gejala atau pesan error]"
disable-model-invocation: true
---

Gejala: $ARGUMENTS

1. Jalankan "Sebelum mulai" di `.claude/rules/delivery.md`. Reproduksi bug lewat perintah atau Playwright MCP. Jika tidak bisa, sebutkan informasi yang kurang dan berhenti.
2. Nyatakan akar masalah dalam satu kalimat beserta buktinya.
3. Perbaiki sebabnya dengan perubahan terkecil yang tuntas. Hapus yang menjadi usang. Jangan merapikan kode lain.
4. Jika kesalahannya bisa dideteksi dari hasil build, tambahkan pemeriksaannya ke `scripts/check-release.mjs`.
5. Ulangi reproduksi, jalankan "Dokumentasi" dan gate dari `delivery.md`.
6. Perbaikan besar atau soal keamanan dan privasi: jalankan `/check` dengan deskripsi singkat.

Berhenti dan tanya bila perbaikan mengubah arah desain, fakta, atau keamanan. Jangan commit atau push.

Balas paling banyak 8 baris: akar masalah, perbaikan, bukti, dan cara mengeceknya. Tutup dengan **Langkah Anda sekarang**: `/save <deskripsi>` atau `/fix <gejala>` lagi.
