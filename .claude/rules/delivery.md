# Dokumentasi, commit, dan push

## Sebelum mulai
1. `git config core.hooksPath .githooks`
2. `git fetch origin`, lalu `git status -sb`. Pekerjaan berlangsung di `staging` lokal. Bot README menulis ke `main` dan `staging`, jadi ambil dulu commit baru dari keduanya: `git merge --ff-only origin/main`, atau "Konflik" bila bercabang.
3. Jika ada perubahan yang bukan milik Anda, tanya pemilik.

## Gate
`pnpm lint` dan `pnpm typecheck` bersamaan, lalu `pnpm build`, lalu `pnpm check` dan `pnpm dlx knip@6` bersamaan. Semua rute tetap SSG di keluaran build. Saat iterasi, cukup lint dan typecheck.

## Dokumentasi
Sebelum commit, perbaiki setiap dokumen yang menjadi salah. Ubah pernyataannya langsung, jangan menambah catatan di sebelahnya. Untuk nama yang diganti atau dihapus, cari dengan `git grep`.

- `CLAUDE.md`, `.claude/`: perintah, struktur, konvensi, alur kerja.
- `DESIGN.md`: token dan komponen yang dipakai.
- `PRODUCT.md`: cakupan dan fakta produk.
- `docs/plan.md`: status, keputusan, catatan sesi.
- `.env.example`, `.github/workflows/`: variabel dan perintah.
- `README.md` dibangkitkan; ubah `src/content` atau `scripts/profile`, bukan file itu.

## Commit
Hanya bila pemilik meminta atau mengetik `/save`.

1. Tinjau semua file di `git status --short` dan diff-nya. Keluarkan secret, nomor telepon, file sementara, dan perubahan yang tidak terkait.
2. Gabungkan perubahan yang berkaitan dalam satu commit, tanpa commit kosong.
3. Pesan: `(type) ringkasan imperatif huruf kecil` dalam bahasa Inggris, baris kosong, lalu isi yang menjelaskan apa dan mengapa. Type: `add`, `update`, `fix`, `remove`, `refactor`, `docs`, `test`, `chore`, `merge`.
4. Tanpa atribusi AI dan tanpa `--no-verify`. Jika hook menolak, perbaiki sebabnya.
5. Verifikasi dengan `git show --stat HEAD` dan `git status --short`.

## Push
Hanya bila pemilik meminta atau mengetik `/save push`. `staging` dulu, lalu commit yang sama ke `main`. Jangan pernah force.

1. `git fetch origin`. Jika `origin/main` atau `origin/staging` punya commit baru, integrasikan dan ulangi gate.
2. `git push origin HEAD:refs/heads/staging`, lalu pastikan `git ls-remote origin refs/heads/staging` sama dengan `git rev-parse HEAD`.
3. `git push origin HEAD:refs/heads/main`, lalu pastikan dengan cara yang sama.

Bot bisa menambah commit README setelah push ke `main`; itu normal.

## Konflik
Baca kedua sisi, lalu `git merge origin/<branch> -m "(merge) integrate <apa> from <branch>"`. Pertahankan perubahan yang masih diperlukan dari kedua sisi. Untuk `README.md`, ambil versi `main`. Ulangi gate. Jika hasil yang benar tidak jelas, tanya pemilik.
