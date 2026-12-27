---
paths:
  - "src/content/**"
  - "src/lib/{seo,json-ld,og}.*"
  - "src/app/llms.txt/**"
  - "scripts/profile/**"
  - "docs/**"
  - "public/cv/**"
  - "PRODUCT.md"
  - "README.md"
---

# Konten, fakta, dan privasi

- Sumber fakta: `docs/Profil Lengkap*.md` (hanya lokal, tidak di-commit), lalu CV. Jika berbeda, profil yang berlaku. Jika file itu tidak ada, minta ke pemilik.
- Semua teks tampil ada di `src/content` dengan tipe `L10n<T>`, bukan di JSX. ID dan EN setara; terjemahan tidak menambah fakta.
- Bedakan peran backend, frontend, full-stack, dan hasil tim. Tanpa metrik, testimoni, atau logo klien karangan.
- Pekerjaan di perusahaan: hanya jabatan, nama perusahaan, dan periode, kecuali pemilik memberi teks yang boleh terbit.
- Tanpa em dash dan en dash pada teks yang tampil (`pnpm check` menolaknya).
- Nomor telepon hanya boleh ada di dalam PDF CV: tidak di HTML, metadata, JSON-LD, README, atau file lain yang di-commit.
- `foto-2` dan `foto-5` tidak pernah terbit atau di-commit. Foto publik hanya hasil `pnpm photos`.

## README profil GitHub
- Dibangkitkan `pnpm readme` dari `src/content` dan data di branch `output`; tidak pernah disunting manual. Kartu lokal ada di `.profile/`. `pnpm readme:data` butuh `GITHUB_TOKEN`.
- `profile-activity.yml` berjalan tiap jam dan saat datanya berubah di `main`.
- `scripts/profile/build.mjs` membaca `experience` menurut urutan. Ubah keduanya bersama, lalu tinjau hasil `pnpm readme`.
- Hanya repo publik milik akun ini yang boleh disebut namanya. Repo privat dan repo akun lain, termasuk perusahaan, hanya dihitung (`scripts/profile/github.mjs`).
- Repo publik bertopik `featured` masuk bagian proyek. Ikon: Simple Icons (CC0) di `scripts/profile/icons`, didaftarkan di `ICONS`. `fontkit` mengubah teks kartu menjadi path.
