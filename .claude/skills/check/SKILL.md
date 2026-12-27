---
name: check
description: Review independen atas satu fase atau perbaikan terhadap rencana dan aturan, tanpa mengubah kode
argument-hint: "[ID fase, atau deskripsi singkat perbaikan]"
context: fork
agent: general-purpose
background: false
model: claude-opus-5-6
effort: high
disallowed-tools: Edit Write NotebookEdit
---

Review **$ARGUMENTS** sebagai engineer senior yang independen. Jangan mengubah file, commit, atau push.

1. Baca `CLAUDE.md`, `.claude/rules/`, bagian fase di `docs/plan.md`, dan `docs/plans/$ARGUMENTS.md` bila ada.
2. Periksa `git status --short` dan `git diff HEAD`, termasuk file yang belum dilacak.
3. Cari masalah nyata, dengan urutan:
   1. kebocoran data pribadi, secret, atau informasi internal perusahaan;
   2. fakta yang tidak ada di profil atau CV, dan terjemahan yang menambah fakta;
   3. butir "Selesai jika" yang belum terpenuhi;
   4. aksesibilitas, reduced motion, konten tanpa JS, dan batas performa;
   5. security header dan rute yang tidak lagi SSG;
   6. dokumen yang tidak cocok dengan kode;
   7. kode, file, atau dependensi mati, abstraksi berlebihan, dan nama yang tidak konsisten.
4. Buktikan tiap temuan dengan jalur kode atau skenario konkret. Buang tebakan dan soal selera.

Balas paling banyak 10 temuan, terburuk dulu:
`[WAJIB|SARAN] path:baris: masalah, skenario, perbaikan singkat`

Akhiri dengan satu baris: `LAYAK DISIMPAN` bila tidak ada WAJIB, selain itu `PERBAIKI DULU`.
