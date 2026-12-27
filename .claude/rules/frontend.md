---
paths:
  - "src/**/*.tsx"
  - "src/app/globals.css"
  - "src/lib/gsap.ts"
  - "DESIGN.md"
---

# Tampilan, motion, dan aksesibilitas

Urutan bila aturan bertabrakan: aksesibilitas dan keterbacaan > performa > `DESIGN.md` > saran skill desain.

## Desain
- Satu ide utama yang hanya masuk akal untuk pemilik situs ini. Uji: apa yang masih diingat pengunjung sejam kemudian?
- Hindari tampilan bawaan AI: gradient ungu atau biru, glassmorphism, blob, card grid seragam, eyebrow chip, emoji sebagai ikon, font yang dipilih karena kebiasaan, copy generik, dan mockup palsu.
- Token hanya di `src/app/globals.css`. Tanpa nilai lepas di komponen.
- Tema light, dark, dan system setara. Tema tersimpan dipasang sebelum paint, tanpa kedipan.

## Motion
- Tujuan setiap animasi bisa dijelaskan dalam satu kalimat.
- Animasikan `transform` dan `opacity`. Properti lain hanya bila terukur aman.
- Pakai `useGSAP` dengan scope dan cleanup. Breakpoint dan reduced motion lewat `gsap.matchMedia`. Jumlah ScrollTrigger kembali ke nilai awal setelah navigasi.
- SSR tidak menyembunyikan konten; status awal animasi dipasang JS. Elemen LCP tidak dimulai dari `opacity: 0`.
- Lenis berjalan lewat `gsap.ticker`; sentuhan tetap native. Efek kursor hanya untuk `pointer: fine`, dan tidak ada informasi yang bergantung pada hover.
- GSAP dan Lenis dimuat setelah konten, di luar chunk kritis.

## Aksesibilitas
- HTML semantik, skip link, urutan baca sama dengan urutan DOM, alt text, dan fokus terlihat yang tidak tertutup elemen lain.
- Fokus pindah ke `main` setelah transisi halaman.
- Kontras teks 4,5:1; teks besar dan kontrol 3:1, di kedua tema. Teks di atas foto diukur pada fotonya.
- Target sentuh minimal 44px. Tanpa scroll horizontal pada 360px dan zoom 200%.

## Performa
- Nilai rilis diukur di URL produksi: median minimal 5 run per halaman. Lokal hanya untuk membandingkan perubahan.
- Foto LCP memakai `fetchPriority="high"`; foto lain lazy dengan `sizes` yang tepat.
- Tunda kerja berat setelah interaksi dengan `src/lib/after-next-paint.ts`.
