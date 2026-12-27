---
name: save
description: Commit pekerjaan yang sudah lolos; dengan awalan push, dorong juga ke staging lalu main
argument-hint: "[push] [ID fase atau deskripsi]"
disable-model-invocation: true
model: claude-sonnet-5-6
effort: medium
---

Simpan **$ARGUMENTS**. Ikuti `.claude/rules/delivery.md`. Push hanya bila argumen diawali `push`.

1. Fase: berhenti kecuali `/check` terakhir berakhir `LAYAK DISIMPAN` dan tidak ada yang berubah sesudahnya.
2. Fase: di `docs/plan.md`, ubah Status menjadi `Selesai (YYYY-MM-DD)`, catat keputusan pemilik yang bertahan, dan perbarui Catatan sesi. Lalu hapus `docs/plans/<ID>.md`.
3. Jalankan "Dokumentasi", gate penuh, lalu "Commit". Berhenti bila ada yang gagal.
4. Dengan `push`: jalankan "Push" sampai kedua branch terverifikasi. Jika tidak ada perubahan baru, dorong commit yang sudah ada.

Jangan melaporkan sukses bila ada verifikasi yang belum dilakukan.

Balas paling banyak 6 baris: hash dan pesan commit, keadaan `staging` dan `main`, dan yang tertahan. Tutup dengan **Langkah Anda sekarang**.
