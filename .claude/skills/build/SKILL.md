---
name: build
description: Kerjakan satu rencana yang sudah disetujui sampai lolos review, lalu berhenti sebelum commit
argument-hint: "[ID fase, mis. F1]"
disable-model-invocation: true
---

Bangun fase **$ARGUMENTS** dari rencananya.

1. Jalankan "Sebelum mulai" di `.claude/rules/delivery.md`. Baca `docs/plans/$ARGUMENTS.md` dan berhenti kecuali isinya `Status: Disetujui`. Lalu baca bagian `$ARGUMENTS` di `docs/plan.md`.
2. Kerjakan langkahnya berurutan. Jalankan cek tiap langkah sebelum lanjut.
3. Koreksi kecil terhadap rencana dicatat satu baris di `## Penyimpangan`. Perubahan arah desain, fakta, dependensi, atau keamanan: berhenti dan tanya.
4. Telusuri diff sendiri dengan "Tanpa sisa" di `.claude/rules/code.md`, lalu jalankan "Dokumentasi" di `delivery.md`.
5. Jalankan gate penuh dari `delivery.md` satu kali. Perbaiki sebabnya, bukan gejalanya.
6. Buktikan setiap butir "Selesai jika". Yang tidak terbukti dilaporkan belum selesai.
7. Fase UI: jalankan `/style $ARGUMENTS`.
8. Jalankan `/check $ARGUMENTS`. Perbaiki setiap temuan WAJIB, lalu ulangi sampai hasilnya `LAYAK DISIMPAN`.

Jangan commit atau push. Jika kegagalan yang sama bertahan tiga kali, berhenti: jelaskan sebab yang paling mungkin dan dua pilihan, dengan satu rekomendasi.

Balas paling banyak 12 baris: hasil, file utama, hasil gate dan review, yang belum terbukti, dan uji manual. Tutup dengan **Langkah Anda sekarang**: uji manual, `/fix <gejala>` bila ada masalah, lalu `/save $ARGUMENTS`.
