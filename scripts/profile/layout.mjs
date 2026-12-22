// Skala teks dan susunan yang dipakai semua kartu README.

import { listText } from "./svg.mjs";

/** Ukuran dalam unit SVG, hampir sama dengan px di kolom README desktop maupun ponsel. */
export const SIZE = {
  headline: (box) => (box.narrow ? 25 : 28),
  title: (box) => (box.narrow ? 23 : 24),
  subtitle: 21,
  body: 16,
  small: 14,
  mono: 13,
};

/** Warna teks di atas plate tinta terbalik terhadap warna di plate terang. */
export const inks = (tone) =>
  tone === "ink"
    ? { main: { tone: "canvas" }, soft: { tone: "canvas", opacity: 0.74 } }
    : { main: { tone: "ink" }, soft: { tone: "ink-2" } };

export const pad = (box) => (box.narrow ? 20 : 28);

/** Menumpuk blok teks dari atas. `gap` adalah jarak sebelum blok. */
export function column(card, box, x = box.x + pad(box), width = box.width - pad(box) * 2) {
  let y = box.y + pad(box);
  return {
    add(value, style, gap = 0) {
      y = card.paragraph(value, x, y + gap, width, style);
      return this;
    },
    space(amount) {
      y += amount;
      return this;
    },
    get y() {
      return y;
    },
  };
}

/**
 * Blok dasar kartu: daftar teknologi, catatan, lalu tautan. Menempel di dasar kartu, sehingga kartu sebaris
 * selalu sejajar; saat pengukuran (tinggi 0) blok ini menambah tinggi.
 */
export function foot(card, box, top, { tech, note, link, tone }) {
  const { main, soft } = inks(tone);
  const x = box.x + pad(box);
  const width = box.width - pad(box) * 2;
  const draw = (target, start) => {
    let y = start;
    if (tech?.length > 0) y = target.paragraph(listText(tech), x, y, width, { font: "mono", size: SIZE.mono, leading: 1.6, ...main });
    if (note) y = target.paragraph(note, x, y, width, { size: SIZE.small, ...soft });
    if (link) {
      y += (y > start ? 12 : 0) + 16;
      target.link(link, x, y, { size: SIZE.body, ...main });
      y += 6;
    }
    return y;
  };

  const height = draw({ paragraph: (value, _x, y, max, style) => card.measureParagraph(value, y, max, style), link() {} }, 0);
  const start = box.height > 0 ? box.y + box.height - pad(box) - height : top + 20;
  return draw(card, start) + pad(box);
}
