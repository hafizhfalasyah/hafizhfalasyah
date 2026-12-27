---
name: draft
description: Rencanakan satu fase dari docs/plan.md dan simpan untuk disetujui pemilik, tanpa menulis kode aplikasi
argument-hint: "[ID fase, mis. F1]"
disable-model-invocation: true
model: claude-opus-5-6
effort: high
---

Rencanakan fase **$ARGUMENTS**. File yang boleh ditulis hanya `docs/plans/$ARGUMENTS.md`.

1. Jalankan "Sebelum mulai" di `.claude/rules/delivery.md`. Di `docs/plan.md`, baca Status, bagian `$ARGUMENTS`, Keputusan, dan Catatan sesi. Berhenti jika fase sebelumnya belum selesai, kecuali pemilik mengizinkan.
2. Baca aturan di `.claude/rules/` yang menyentuh fase ini, lalu kode yang akan berubah. Pastikan API framework di `node_modules/next/dist/docs/`, bukan dari ingatan.
3. Bandingkan pendekatan hanya bila pilihannya berdampak. Ambil yang paling sederhana dan memenuhi kriteria.
4. Fase desain: tawarkan dua sampai tiga arah yang benar-benar berbeda, dengan satu rekomendasi. Pakai skill `impeccable` dan `design-taste-frontend` sebagai pengkritik.
5. Tulis rencana, paling banyak 80 baris:

```markdown
# <ID>: <nama>
Status: Draft

## Hasil
## Pendekatan        (pilihan utama, masing-masing dengan satu alasan)
## File              (path: buat, ubah, atau hapus, dan tanggung jawabnya)
## Langkah           (berurutan, kecil, masing-masing dengan cara ceknya)
## Kondisi UI        (hanya fase UI: lebar layar, tema, bahasa, keyboard, reduced motion, tanpa JS)
## Risiko            (performa, aksesibilitas, privasi)
## Dihapus           (yang tidak terpakai lagi)
## Dokumen           (yang menjadi salah karena perubahan ini)
## Pertanyaan        (hanya pilihan milik pemilik, dengan saran jawaban)
```

6. Cocokkan dengan setiap butir "Selesai jika". Buang yang tidak dibutuhkan.

Balas paling banyak 12 baris: hasil, pilihan utama, risiko, dan pertanyaan. Tutup dengan **Langkah Anda sekarang**.

Setelah disetujui, ubah menjadi `Status: Disetujui`, lalu arahkan ke `/clear` dan `/build $ARGUMENTS`. Jangan mulai membangun.
