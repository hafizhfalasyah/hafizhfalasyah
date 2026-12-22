// Kartu SVG untuk README profil. GitHub menampilkan SVG sebagai <img>, jadi font luar tidak termuat:
// setiap teks diubah menjadi path dari font yang sama dengan situs.

import { readFileSync } from "node:fs";
import path from "node:path";
import { openSync } from "fontkit";

import { ROOT } from "./state.mjs";

const fontFile = (name) => openSync(path.join(ROOT, "assets/fonts", `${name}.ttf`));

const FONTS = {
  text: fontFile("mona-sans-500"),
  wide: fontFile("mona-sans-wide-800"),
  mono: fontFile("martian-mono-400"),
};

// --- Token warna: dibaca dari globals.css agar README tidak punya palet sendiri. ---

/** oklch dengan chroma 0 ke hex sRGB: linear = L^3, lalu gamma sRGB. */
function grayHex(lightness) {
  const linear = lightness ** 3;
  const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
  const channel = Math.round(srgb * 255)
    .toString(16)
    .padStart(2, "0");
  return `#${channel.repeat(3)}`;
}

function readTokens() {
  const css = readFileSync(path.join(ROOT, "src/app/globals.css"), "utf8");
  const pattern = /--color-([a-z0-9-]+):\s*light-dark\(oklch\(([\d.]+) 0 0\),\s*oklch\(([\d.]+) 0 0\)\)/g;
  const tokens = { light: {}, dark: {} };
  for (const [, name, light, dark] of css.matchAll(pattern)) {
    tokens.light[name] = grayHex(Number(light));
    tokens.dark[name] = grayHex(Number(dark));
  }
  for (const required of ["canvas", "plate-1", "plate-2", "plate-3", "ink", "ink-2", "ink-3"]) {
    if (!tokens.light[required]) throw new Error(`Token --color-${required} tidak ditemukan di globals.css`);
  }
  return tokens;
}

const TOKENS = readTokens();

// --- Ikon: Simple Icons 16.41.0 (CC0-1.0), satu path pada kanvas 24x24. ---

const iconCache = new Map();

function iconPath(name) {
  if (!iconCache.has(name)) {
    const svg = readFileSync(path.join(import.meta.dirname, "icons", `${name}.svg`), "utf8");
    iconCache.set(name, svg.match(/<path d="([^"]+)"/)[1]);
  }
  return iconCache.get(name);
}

// --- Teks ---

const layoutCache = new Map();

function layout(fontKey, value) {
  const key = `${fontKey}\0${value}`;
  let run = layoutCache.get(key);
  if (!run) {
    const font = FONTS[fontKey];
    for (const char of value) {
      if (!font.hasGlyphForCodePoint(char.codePointAt(0))) {
        throw new Error(`Font ${fontKey} tidak punya glif "${char}" (teks: ${value})`);
      }
    }
    run = font.layout(value);
    layoutCache.set(key, run);
  }
  return run;
}

/** Teks dari API: tanpa em dash, dan tanpa karakter yang tidak dimiliki font kartu (misalnya emoji). */
export function cleanText(value) {
  return [...value.replace(/\s*[\u2013\u2014]\s*/g, " - ")]
    .filter((char) => FONTS.text.hasGlyphForCodePoint(char.codePointAt(0)))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

export function measure(value, { font = "text", size, tracking = 0 }) {
  const run = layout(font, value);
  const units = run.positions.reduce((sum, position) => sum + position.xAdvance, 0);
  return (units / FONTS[font].unitsPerEm) * size + tracking * size * Math.max(0, run.glyphs.length - 1);
}

const NBSP = "\u00a0";

/** Daftar dipisah koma yang hanya boleh patah di antara item, bukan di tengah nama atau sebelum angkanya. */
export const listText = (items) => items.map((item) => item.replaceAll(" ", NBSP)).join(", ");

/** Potongan terbesar yang muat: item utuh, lalu per kata, lalu per huruf untuk nama repo yang sangat panjang. */
function fit(part, style, maxWidth) {
  const text = part.replaceAll(NBSP, " ");
  if (measure(text, style) <= maxWidth) return [text];
  if (part.includes(NBSP)) return part.split(NBSP).flatMap((word) => fit(word, style, maxWidth));
  const pieces = [""];
  for (const char of text) {
    if (pieces.at(-1) && measure(pieces.at(-1) + char, style) > maxWidth) pieces.push("");
    pieces[pieces.length - 1] += char;
  }
  return pieces;
}

export function wrap(value, style, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of value.split(" ").flatMap((part) => fit(part, style, maxWidth))) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && measure(candidate, style) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const round = (number) => Math.round(number * 100) / 100;

export const escapeXml = (value) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// --- Kartu ---

/**
 * `theme`: "light" atau "dark" untuk varian lebar (dipilih <picture>), "auto" untuk varian sempit,
 * yang mengikuti tema sistem lewat CSS di dalam SVG.
 */
export class Card {
  constructor(theme, width) {
    this.theme = theme;
    this.width = width;
    this.body = [];
    this.glyphs = new Map();
    this.animated = false;
  }

  push(markup) {
    this.body.push(markup);
  }

  rect(x, y, width, height, tone, opacity) {
    const alpha = opacity === undefined ? "" : ` fill-opacity="${opacity}"`;
    this.push(`<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" class="${tone}"${alpha}/>`);
  }

  path(d, tone, opacity) {
    const alpha = opacity === undefined ? "" : ` fill-opacity="${opacity}"`;
    this.push(`<path d="${d}" class="${tone}"${alpha}/>`);
  }

  icon(name, x, y, size, tone = "ink") {
    this.push(`<path d="${iconPath(name)}" class="${tone}" transform="translate(${round(x)} ${round(y)}) scale(${round((size / 24) * 1000) / 1000})"/>`);
  }

  /** `y` adalah baseline. Mengembalikan lebar teks. */
  text(value, x, y, { font = "text", size, tone = "ink", tracking = 0, opacity, anchor = "start" }) {
    const run = layout(font, value);
    const { unitsPerEm } = FONTS[font];
    const scale = size / unitsPerEm;
    const width = measure(value, { font, size, tracking });
    const start = { start: x, middle: x - width / 2, end: x - width }[anchor];
    let cursor = 0;
    const uses = run.glyphs.map((glyph, index) => {
      const position = run.positions[index];
      const offset = cursor + position.xOffset;
      cursor += position.xAdvance + tracking * unitsPerEm;
      const d = glyph.path.toSVG();
      if (!d) return "";
      const id = `${font[0]}${glyph.id}`;
      this.glyphs.set(id, d);
      return `<use href="#${id}" x="${Math.round(offset)}"/>`;
    });
    const alpha = opacity === undefined ? "" : ` fill-opacity="${opacity}"`;
    this.push(
      `<g class="${tone}"${alpha} transform="translate(${round(start)} ${round(y)}) scale(${round(scale * 1000) / 1000} ${-round(scale * 1000) / 1000})">${uses.join("")}</g>`,
    );
    return width;
  }

  /** Paragraf dari puncak `top`. Mengembalikan tepi bawahnya. */
  paragraph(value, x, top, maxWidth, { leading = 1.45, ...style }) {
    const lineHeight = style.size * leading;
    const lines = wrap(value, style, maxWidth);
    lines.forEach((line, index) => this.text(line, x, top + index * lineHeight + lineHeight / 2 + style.size * 0.36, style));
    return top + lines.length * lineHeight;
  }

  /** Tepi bawah paragraf tanpa menggambarnya. */
  measureParagraph(value, top, maxWidth, { leading = 1.45, ...style }) {
    return top + wrap(value, style, maxWidth).length * style.size * leading;
  }

  /** Tautan bergaya "action link" situs: garis bawah 1px. */
  link(value, x, y, style) {
    const width = this.text(value, x, y, style);
    this.rect(x, y + style.size * 0.24, width, 1.25, style.tone ?? "ink", style.opacity);
  }

  /** Muncul sekali dari bawah; tanpa animasi atau dengan reduced motion, isinya langsung tampil. */
  rise(delay, draw) {
    this.animated = true;
    this.push(`<g class="rise" style="animation-delay:${delay}ms">`);
    draw();
    this.push("</g>");
  }

  styles() {
    const fills = (theme) =>
      Object.entries(TOKENS[theme])
        .map(([name, hex]) => `.${name}{fill:${hex}}`)
        .join("");
    const colors =
      this.theme === "auto"
        ? `${fills("light")}@media (prefers-color-scheme:dark){${fills("dark")}}`
        : fills(this.theme);
    const motion = this.animated
      ? "@media (prefers-reduced-motion:no-preference){.rise{animation:rise .7s cubic-bezier(.16,1,.3,1) both}@keyframes rise{from{opacity:.35;transform:translateY(14px)}to{opacity:1;transform:none}}}"
      : "";
    return colors + motion;
  }

  svg(height, label) {
    const defs = [...this.glyphs].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join("");
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${height}" viewBox="0 0 ${this.width} ${height}" role="img" aria-label="${escapeXml(label)}">`,
      `<title>${escapeXml(label)}</title>`,
      `<style>${this.styles()}</style>`,
      `<defs>${defs}</defs>`,
      ...this.body,
      "</svg>\n",
    ].join("");
  }
}

export const WIDE = 840;
const NARROW = 320;
const GAP = 12;

/** Di bawah lebar ini kolom README terlalu sempit untuk dua kartu berdampingan. */
const NARROW_MEDIA = "(max-width: 1100px)";
/** Batas lebar kartu sempit di tablet; di ponsel `max-width: 100%` yang berlaku. */
const NARROW_DISPLAY = 440;

const COLUMN = (WIDE - GAP * 5) / 6;

/**
 * Tempat kartu di grid 6 kolom. Kartu pertama dan terakhir menempel di tepi, sejajar dengan teks README;
 * gutter hanya ada di antara kartu, separuh di tiap gambar.
 */
function slots(cards) {
  return cards.map(({ span }, index) => {
    const left = index === 0 ? 0 : GAP / 2;
    const right = index === cards.length - 1 ? 0 : GAP / 2;
    const width = COLUMN * span + GAP * (span - 1);
    return { left, width, slot: left + width + right };
  });
}

/**
 * Satu baris bento. Setiap kartu: `{ name, span, tone, label, href, draw }`, dengan jumlah `span` 6.
 * `draw(card, box)` mengembalikan tepi bawah isinya; tinggi baris mengikuti isi tertinggi, jadi teks yang
 * berubah tidak pernah terpotong. Saat pengukuran, `box.height` bernilai 0.
 */
export function renderRow(cards, base, { minHeight = 0 } = {}) {
  const top = GAP / 2;
  const paint = (spec, theme, width, box) => {
    const card = new Card(theme, width);
    if (box.height) card.rect(box.x, box.y, box.width, box.height, spec.tone);
    return { card, bottom: spec.draw(card, box) };
  };

  const files = [];
  const places = slots(cards);
  const wideBox = (place, height) => ({ x: place.left, y: top, width: place.width, height, narrow: false });
  const rowHeight = Math.ceil(
    Math.max(minHeight, ...cards.map((spec, index) => paint(spec, "light", places[index].slot, wideBox(places[index], 0)).bottom + top)),
  );

  cards.forEach((spec, index) => {
    const place = places[index];
    for (const theme of ["light", "dark"]) {
      const { card } = paint(spec, theme, place.slot, wideBox(place, rowHeight - GAP));
      files.push({ file: `${spec.name}-${theme}.svg`, content: card.svg(rowHeight, spec.label) });
    }
    const narrowBox = (height) => ({ x: 0, y: top, width: NARROW, height, narrow: true });
    const height = Math.ceil(paint(spec, "light", NARROW, narrowBox(0)).bottom + top);
    const { card } = paint(spec, "auto", NARROW, narrowBox(height - GAP));
    files.push({ file: `${spec.name}-narrow.svg`, content: card.svg(height, spec.label) });
  });

  return { files, markup: cards.map((spec, index) => picture(spec, places[index].slot / WIDE, base)).join("") };
}

/** Markup satu kartu. `base` adalah URL tempat file SVG berada, `alt` menggantikan label yang sering berubah. */
function picture({ name, label, alt = label, href }, share, base) {
  const percent = Math.floor(share * 10000) / 100;
  const image = [
    "<picture>",
    // Hanya query lebar di sini: GitHub menulis ulang seluruh `media` yang memuat prefers-color-scheme.
    `<source media="${NARROW_MEDIA}" srcset="${base}/${name}-narrow.svg" width="${NARROW_DISPLAY}">`,
    `<source media="(prefers-color-scheme: dark)" srcset="${base}/${name}-dark.svg">`,
    `<img src="${base}/${name}-light.svg" width="${percent}%" align="top" alt="${escapeXml(alt)}">`,
    "</picture>",
  ].join("");
  return href ? `<a href="${escapeXml(href)}">${image}</a>` : image;
}
