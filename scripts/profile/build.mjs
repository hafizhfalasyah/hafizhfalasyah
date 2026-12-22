// Membangun README profil dan semua kartunya dari `src/content` dan data GitHub: `pnpm readme`.
// Pemakaian: node scripts/profile/build.mjs [folder state]. Data GitHub diambil terpisah oleh `github.mjs`;
// tanpa folder state, dipakai data terakhir di branch `output`.

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { credentials, recognition } from "../../src/content/credentials.ts";
import { education } from "../../src/content/education.ts";
import { experience } from "../../src/content/experience.ts";
import { profile } from "../../src/content/profile.ts";
import { projects } from "../../src/content/projects.ts";
import { skillGroups } from "../../src/content/skills.ts";
import { logoRects } from "../../src/lib/logo.ts";
import { activityCards, activityDetails, escapeMarkdown, recentDetails } from "./activity.mjs";
import { STATE_DIR, ROOT } from "./state.mjs";
import { SIZE, column, foot, inks, pad } from "./layout.mjs";
import { cleanText, escapeXml, listText, renderRow, wrap } from "./svg.mjs";

const stateDir = path.resolve(process.argv[2] ?? STATE_DIR);
const USER = profile.github.href.split("/").pop();
const ASSET_BASE = `https://raw.githubusercontent.com/${USER}/${USER}/output`;

const dataFile = path.join(stateDir, "data.json");
const github = JSON.parse(
  existsSync(dataFile)
    ? await readFile(dataFile, "utf8")
    : execFileSync("git", ["show", "origin/output:data.json"], { cwd: ROOT, encoding: "utf8" }),
);

/** Isi dengan URL produksi setelah situs di-deploy; tombol "Website" lalu muncul sendiri. */
const WEBSITE_URL = null;

/**
 * Tautan di `src/content` yang tidak bisa dibuka pengunjung (diperiksa 2026-12-22), jadi tidak dipasang:
 * domain Govind Abra tidak lagi membuka situs aslinya, dan repo Mentorin privat.
 */
const UNREACHABLE = new Set(["https://www.govindabraenterprise.com", "https://github.com/hafizhfalasyah/mentorin"]);

const fullName = `${profile.name.first} ${profile.name.last}`;
const bySlug = (slug) => projects.find((project) => project.slug === slug);
const hostOf = (href) => new URL(href).hostname.replace(/^www\./, "");
const UNREACHABLE_SITES = new Set([...UNREACHABLE].map(hostOf).filter((host) => host !== "github.com"));
const linkOf = (project, kind) => project.links.find((link) => link.kind === kind && !UNREACHABLE.has(link.href))?.href;
const groupLabels = (title) => skillGroups.find((group) => group.title.en === title).items.map((item) => item.label.en);

/**
 * Teks kartu: ringkasan dari `brief`, `approach`, `highlights`, dan `outcome` proyek. Tidak menambah
 * fakta; kalimat lengkapnya ada di bagian <details> yang diambil langsung dari data.
 */
const PROJECT_CARDS = {
  "hismaya-cahaya-rahayu": {
    tone: "ink",
    problem: "A bilingual certification-services platform that needed structured content, secure sign-in, and admin workflows.",
    result: "A production-ready platform for managing certification and training services.",
    stack: "Next.js, TypeScript, PostgreSQL, Prisma, NextAuth",
  },
  "govind-abra-enterprise": {
    tone: "plate-1",
    problem: "A company profile platform that also had to show real-time insight into website performance.",
    result: "A production-ready platform with content management, visitor tracking, and analytics.",
    stack: "Laravel, MySQL, JavaScript, Tailwind CSS",
  },
  kripiku: {
    tone: "plate-1",
    problem: "A local MSME managed its catalog, stock, and sales by hand, which limited efficiency and online reach.",
    result: "Bronze Award at International Capstone Expo 2024 and a registered Indonesian copyright.",
    stack: "Laravel, MySQL, Bootstrap, Midtrans, RajaOngkir",
  },
  "mentorin-education": {
    tone: "plate-2",
    problem: "A Computer-Based Test platform with realistic online exams, study material, and score evaluation.",
    result: "A smooth exam flow from answering questions to the score recap.",
    stack: "Laravel, MySQL, JavaScript, jQuery, Midtrans",
  },
};

// --- Hero ---

function hero(card, box) {
  const x = box.x + pad(box);
  const nameSize = box.narrow ? 54 : 94;
  const nameStyle = { font: "wide", size: nameSize, tracking: -0.02 };

  const mark = box.narrow ? 30 : 36;
  const unit = mark / 16;
  const markY = box.y + pad(box);
  for (const rect of logoRects) {
    // Tiang kiri monogram mulai di x = 1, jadi digeser agar rata dengan teks di bawahnya.
    card.rect(x + (rect.x - 1) * unit, markY + rect.y * unit, rect.width * unit, rect.height * unit, "ink");
  }

  let y = markY + mark + (box.narrow ? 30 : 34) + nameSize * 0.73;
  card.rise(60, () => card.text(profile.name.first, x - nameSize * 0.05, y, nameStyle));
  y += nameSize * 0.93;
  card.rise(160, () => card.text(profile.name.last, x - nameSize * 0.05, y, nameStyle));

  const width = box.width - pad(box) * 2;
  let bottom = y + 24;
  card.rise(280, () => {
    bottom = card.paragraph(profile.role, x, bottom, width, { size: box.narrow ? 21 : 24, leading: 1.35 });
    bottom = card.paragraph(profile.location.en, x, bottom + 2, width, { size: SIZE.body, tone: "ink-2" });
    bottom = card.paragraph("Freelance at Solveit Indonesia since January 2024.", x, bottom + 14, width, { size: SIZE.body, tone: "ink-2" });
    bottom = card.paragraph("Open to discussion and collaboration.", x, bottom, width, { size: SIZE.body, tone: "ink-2" });
  });
  return bottom + pad(box);
}

const photoData = `data:image/webp;base64,${(await readFile(path.join(ROOT, "public/photos/foto-7-828.webp"))).toString("base64")}`;

/** Potongan foto-7 (828x1104) hasil `pnpm photos`; hanya dipotong, tidak diubah. */
function photo(card, box) {
  const crop = box.narrow ? "268 318 560 434" : "322 300 506 700";
  if (box.height > 0) {
    card.push(
      `<svg x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" viewBox="${crop}" preserveAspectRatio="xMidYMid slice"><image href="${photoData}" width="828" height="1104"/></svg>`,
    );
  }
  return box.narrow ? 256 : 0;
}

// --- Tombol ---

function button({ title, caption, tone }) {
  return (card, box) => {
    const { main, soft } = inks(tone);
    const x = box.x + pad(box);
    card.link(title, x, box.y + 36, { size: 21, ...main });
    card.text(caption, x, box.y + 63, { size: SIZE.small, ...soft });
    return box.y + 82;
  };
}

// --- Pengalaman ---

function solveit(card, box) {
  const job = experience[0];
  const flow = column(card, box)
    .add(job.title.en, { font: "wide", size: SIZE.title(box), leading: 1.15 })
    .add("Solveit Indonesia, freelance and remote", { size: SIZE.body }, 8)
    .add(job.period.en, { font: "mono", size: SIZE.mono, tone: "ink-2" }, 4)
    .space(8);
  const x = box.x + pad(box);
  for (const line of [
    "Delivered 5+ production-ready web applications for business, education, certification, and organization clients.",
    "Designed relational schemas and REST APIs with authentication and RBAC.",
    "Integrated Midtrans payments and RajaOngkir logistics.",
    "Deployed to VPS and shared hosting, and introduced PHPUnit tests.",
  ]) {
    const top = flow.y + 10;
    card.rect(x, top + 9, 6, 6, "ink");
    flow.space(card.paragraph(line, x + 20, top, box.width - pad(box) * 2 - 20, { size: SIZE.body, tone: "ink-2" }) - flow.y);
  }
  return foot(card, box, flow.y, { tech: job.technologies, link: "Full responsibilities below" });
}

function kkn(card, box) {
  const job = experience[1];
  const flow = column(card, box)
    .add(job.title.en, { font: "wide", size: SIZE.title(box), leading: 1.15 })
    .add("KKN community service program, Universitas Negeri Malang", { size: SIZE.body }, 8)
    .add(job.period.en, { font: "mono", size: SIZE.mono, tone: "ink-2" }, 4)
    .add(
      "Built SIRADJU, an offline desktop app that automates a village government's infrastructure budgeting. Handled alone, from requirements to handover.",
      { size: SIZE.body, tone: "ink-2" },
      16,
    );
  return foot(card, box, flow.y, { tech: job.technologies, link: "SIRADJU source code" });
}

// --- Proyek ---

const projectLabel = (project) => {
  if (linkOf(project, "site")) return `Live site: ${hostOf(linkOf(project, "site"))}`;
  return linkOf(project, "github") ? "Source on GitHub" : "Private repository, read the details";
};

function projectCard(project) {
  const copy = PROJECT_CARDS[project.slug];
  return (card, box) => {
    const { main, soft } = inks(copy.tone);
    const flow = column(card, box)
      .add(project.name, { font: "wide", size: SIZE.headline(box), leading: 1.12, ...main })
      .add(project.role.en.replace(", Solveit Indonesia", " at Solveit Indonesia"), { size: SIZE.body, ...main }, 12)
      .add(project.period.en, { font: "mono", size: SIZE.mono, ...soft }, 4)
      .add(copy.problem, { size: SIZE.body, ...soft }, 18)
      .add("Result", { size: SIZE.small, ...main }, 16)
      .add(copy.result, { size: SIZE.body, ...soft }, 2);
    return foot(card, box, flow.y, { tech: copy.stack.split(", "), link: projectLabel(project), tone: copy.tone });
  };
}

/** Repo publik bertopik "featured" yang belum punya kartu; semua teksnya dari GitHub. */
const knownRepositories = new Set(projects.flatMap((project) => project.links.map((link) => link.href.toLowerCase())));
const featuredRepositories = github.featured
  .filter((repository) => !knownRepositories.has(repository.url.toLowerCase()))
  .map((repository) => ({ ...repository, description: cleanText(repository.description ?? "") }));

const longDate = (day) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(day));

const repositoryCard = (repository) => (card, box) => {
  const flow = column(card, box)
    .add(repository.name, { font: "wide", size: SIZE.headline(box), leading: 1.12 })
    .add(`Updated ${longDate(repository.updated)}`, { font: "mono", size: SIZE.mono, tone: "ink-2" }, 8);
  if (repository.description) flow.add(repository.description, { size: SIZE.body, tone: "ink-2" }, 16);
  return foot(card, box, flow.y, { tech: repository.languages, link: "Source on GitHub" });
};

// --- Lapisan teknologi ---

const LAYER_TONES = ["ink", "plate-3", "plate-2", "canvas"];

/** Lapisan pertama di data (model data) adalah fondasi, jadi digambar paling bawah dan muncul lebih dulu. */
function layers(card, box) {
  const flow = column(card, box)
    .add(profile.principle.title.en, { font: "wide", size: SIZE.headline(box), leading: 1.15 })
    .add(profile.principle.body.en, { size: SIZE.body, tone: "ink-2" }, 8);

  const stack = profile.layers.en;
  const step = box.narrow ? 8 : 28;
  const techStyle = { font: "mono", size: SIZE.mono };
  // Semua teknologi mulai di satu garis tegak, walau tiap lapisan makin menjorok.
  const techX = box.x + pad(box) + step * (stack.length - 1) + 18 + 124;

  let y = flow.y + 22;
  for (let index = stack.length - 1; index >= 0; index -= 1) {
    const layer = stack[index];
    const inset = index * step;
    const x = box.x + pad(box) + inset;
    const width = box.width - pad(box) * 2 - inset * 2;
    const textX = box.narrow ? x + 14 : techX;
    const inner = x + width - (box.narrow ? 14 : 18) - textX;
    const tone = LAYER_TONES[index];
    const { main } = inks(tone);
    const techLines = wrap(listText(layer.technologies), techStyle, inner);
    const textHeight = techLines.length * 20 + (box.narrow ? 26 : 0);
    const height = Math.max(58, textHeight + 24);
    const top = y;
    card.rise((index + 1) * 110, () => {
      card.rect(x, top, width, height, tone);
      let textY = top + (height - textHeight) / 2;
      card.text(layer.label, x + (box.narrow ? 14 : 18), box.narrow ? textY + 17 : top + height / 2 + 6, { size: 17, ...main });
      if (box.narrow) textY += 26;
      techLines.forEach((line, row) => {
        card.text(line, textX, textY + row * 20 + 15, { ...techStyle, ...main });
      });
    });
    y += height + 4;
  }
  return y - 4 + pad(box);
}

/** Nama teknologi di `src/content` ke file ikon. Yang tidak punya logo di Simple Icons tetap tampil sebagai teks. */
const ICONS = {
  PHP: "php",
  JavaScript: "javascript",
  TypeScript: "typescript",
  Python: "python",
  HTML5: "html5",
  CSS3: "css",
  Laravel: "laravel",
  "React.js": "react",
  "Next.js": "nextdotjs",
  "Tailwind CSS": "tailwindcss",
  Bootstrap: "bootstrap",
  jQuery: "jquery",
  MySQL: "mysql",
  PostgreSQL: "postgresql",
  "Prisma ORM": "prisma",
  Zod: "zod",
  Git: "git",
  GitHub: "github",
  Vite: "vite",
};

const projectTechnologies = [...new Set(projects.flatMap((project) => project.technologies))];
const technologiesFrom = (names) => names.filter((name) => projectTechnologies.includes(name));

/** Isi tiap kategori dari grup keahlian di data, ditambah teknologi yang hanya tertulis pada proyek. */
const TOOLKIT = [
  ["Languages", [...groupLabels("Programming languages"), ...technologiesFrom(["HTML5", "CSS3"])]],
  ["Frameworks", groupLabels("Frameworks and libraries")],
  ["Data", [...groupLabels("Database"), ...technologiesFrom(["Prisma ORM", "Zod"])]],
  ["Tools", groupLabels("Tools and DevOps")],
].map(([title, items]) => ({ title, items: items.filter((item) => ICONS[item]) }));

const TOOLKIT_TEXT = ["Programming languages", "Frameworks and libraries", "Tools and DevOps", "Third-party integration"]
  .flatMap(groupLabels)
  .filter((item) => !ICONS[item]);

function toolkit(card, box) {
  const left = box.x + pad(box);
  const inner = box.width - pad(box) * 2;
  const labelStyle = { size: SIZE.small, tone: "ink-2" };
  const textStyle = { font: "mono", size: SIZE.mono, leading: 1.6 };
  let y = box.y + pad(box);

  if (box.narrow) {
    TOOLKIT.forEach(({ title, items }, row) => {
      y = card.paragraph(title, left, y, inner, labelStyle) + 8;
      card.rise(row * 90, () => {
        items.forEach((item, index) => {
          const x = left + (index % 2) * (inner / 2);
          const top = y + Math.floor(index / 2) * 38;
          card.icon(ICONS[item], x, top, 24);
          card.text(item, x + 34, top + 17.5, { size: SIZE.small });
        });
      });
      y += Math.ceil(items.length / 2) * 38 + 16;
    });
    y = card.paragraph("Also", left, y, inner, labelStyle);
    return card.paragraph(listText(TOOLKIT_TEXT), left, y + 6, inner, textStyle) + pad(box);
  }

  const labelWidth = 118;
  const step = (inner - labelWidth) / 6;
  TOOLKIT.forEach(({ title, items }, row) => {
    card.text(title, left, y + 21, { size: SIZE.body });
    card.rise(row * 90, () => {
      items.forEach((item, index) => {
        const middle = left + labelWidth + (index % 6) * step + step / 2;
        const top = y + Math.floor(index / 6) * 84;
        card.icon(ICONS[item], middle - 16, top, 32);
        card.text(item, middle, top + 54, { ...labelStyle, anchor: "middle" });
      });
    });
    y += Math.ceil(items.length / 6) * 84 + (row === TOOLKIT.length - 1 ? 0 : 8);
  });
  card.text("Also", left, y + 15, { size: SIZE.body });
  return card.paragraph(listText(TOOLKIT_TEXT), left + labelWidth + 18, y, inner - labelWidth - 18, textStyle) + pad(box);
}

// --- Pendidikan, penghargaan, sertifikasi ---

const university = education[0];
const award = recognition.award;

function degree(card, box) {
  const flow = column(card, box)
    .add("3.84/4.00", { font: "wide", size: box.narrow ? 42 : 64, leading: 1.05, tracking: -0.02 })
    .add("GPA, graduated Cum Laude", { size: SIZE.body, tone: "ink-2" }, 4)
    .add(university.program.en, { size: box.narrow ? 19 : 22, leading: 1.3 }, 22)
    .add(university.school, { size: SIZE.body, tone: "ink-2" }, 6)
    .add(university.period.en, { font: "mono", size: SIZE.mono, tone: "ink-2" }, 6);
  const languages = profile.languages.items.en.map((item) => `${item.term} (${item.detail.toLowerCase()})`).join(", ");
  return foot(card, box, flow.y, { note: `Languages: ${languages}` });
}

function bronze(card, box) {
  const { main, soft } = inks("ink");
  const flow = column(card, box)
    .add(award.title.en, { font: "wide", size: SIZE.headline(box), leading: 1.12, ...main })
    .add(award.subject, { size: 17, leading: 1.35, ...main }, 14)
    .add('Theme "Technology for Society". Received with the team for Kripiku.', { size: SIZE.body, ...soft }, 12)
    .add("May 2024", { font: "mono", size: SIZE.mono, ...soft }, 12);
  return foot(card, box, flow.y, { link: "Kripiku source code", tone: "ink" });
}

function copyrights(card, box) {
  const flow = column(card, box).add("Registered copyrights", { font: "wide", size: SIZE.subtitle, leading: 1.2 });
  for (const item of recognition.copyrights) {
    flow
      .add(item.subject, { size: SIZE.body }, 16)
      .add(`Registered ${item.year}`, { font: "mono", size: SIZE.mono, tone: "ink-2" }, 2);
  }
  return foot(card, box, flow.y, { note: "Ministry of Law and Human Rights of Indonesia" });
}

const CERTIFICATE_ISSUERS = ["Course-Net Indonesia, MSIB Batch 7", "Talenta AI Indonesia with Microsoft", "Cisco Networking Academy"];
const CERTIFICATE_NAMES = ["Cyber Security Specialist", credentials.items[1].name.en, "IT Essentials"];
const CERTIFICATE_DATES = ["September - December 2024", "June 2024", "May 2023"];

function certificates(card, box) {
  const flow = column(card, box).add("Training and certifications", { font: "wide", size: SIZE.subtitle, leading: 1.2 });
  CERTIFICATE_NAMES.forEach((name, index) => {
    flow
      .add(name, { size: SIZE.body, leading: 1.35 }, 16)
      .add(CERTIFICATE_ISSUERS[index], { size: SIZE.small, tone: "ink-2" }, 2)
      .add(CERTIFICATE_DATES[index], { font: "mono", size: SIZE.mono, tone: "ink-2" }, 2);
  });
  return flow.y + pad(box);
}

// --- Susunan ---

const [solveitJob, kknJob] = experience;
const featured = projects.filter((project) => project.featured);
const siradju = bySlug("siradju");
const cvPath = `public${profile.cvHref}`;

const summaryOf = (project) => {
  const copy = PROJECT_CARDS[project.slug];
  return `${project.name}. ${project.role.en}, ${project.period.en}. ${copy.problem} Result: ${copy.result} Stack: ${copy.stack}.`;
};

const buttons = [
  WEBSITE_URL && { name: "button-website", title: "Website", caption: new URL(WEBSITE_URL).hostname, tone: "ink", href: WEBSITE_URL },
  { name: "button-cv", title: "Download CV", caption: "PDF, in English", tone: WEBSITE_URL ? "plate-2" : "ink", href: cvPath },
  { name: "button-linkedin", title: "LinkedIn", caption: "in/hafizhfalasyah", tone: "plate-1", href: profile.linkedin.href },
  { name: "button-email", title: "Email me", caption: profile.email, tone: "plate-2", href: `mailto:${profile.email}` },
].filter(Boolean);

/** Kartu berpasangan; kartu terakhir melebar bila jumlahnya ganjil, sehingga grid tidak pernah berlubang. */
function pairs(cards) {
  const rows = [];
  for (let index = 0; index < cards.length; index += 2) {
    const row = cards.slice(index, index + 2);
    rows.push([row.map((card) => ({ ...card, span: 6 / row.length })), {}]);
  }
  return rows;
}

const SECTIONS = {
  hero: [
    [
      [
        {
          name: "hero",
          span: 4,
          tone: "plate-1",
          draw: hero,
          label: `${fullName}, ${profile.role} in ${profile.location.en}. Freelance at Solveit Indonesia since January 2024. Open to discussion and collaboration.`,
        },
        { name: "portrait", span: 2, tone: "plate-2", draw: photo, label: `Black and white photo of ${fullName}` },
      ],
      { minHeight: 380 },
    ],
    [
      buttons.map((spec) => ({
        ...spec,
        span: 6 / buttons.length,
        draw: button(spec),
        label: spec.name === "button-email" ? `Email ${profile.email}` : `${spec.title}: ${spec.caption}`,
      })),
      {},
    ],
  ],
  experience: [
    [
      [
        {
          name: "experience-solveit",
          span: 4,
          tone: "plate-1",
          draw: solveit,
          href: "#user-content-experience-details",
          label: `${solveitJob.title.en} at Solveit Indonesia, freelance and remote, ${solveitJob.period.en}. ${solveitJob.responsibilities.en.join(" ")}`,
        },
        {
          name: "experience-kkn",
          span: 2,
          tone: "plate-2",
          draw: kkn,
          href: linkOf(siradju, "github"),
          label: `${kknJob.title.en}, KKN Program, Universitas Negeri Malang, ${kknJob.period.en}. ${kknJob.summary.en}`,
        },
      ],
      {},
    ],
  ],
  projects: pairs([
    ...featured.map((project) => ({
      name: `project-${project.slug}`,
      tone: PROJECT_CARDS[project.slug].tone,
      draw: projectCard(project),
      href: linkOf(project, "site") ?? linkOf(project, "github") ?? "#user-content-project-details",
      label: summaryOf(project),
    })),
    ...featuredRepositories.map((repository, index) => ({
      name: `repository-${repository.name.toLowerCase()}`,
      tone: index % 4 === 0 || index % 4 === 3 ? "plate-2" : "plate-1",
      draw: repositoryCard(repository),
      href: repository.url,
      label: [`${repository.name}.`, repository.description, `Languages: ${repository.languages.join(", ")}.`].join(" "),
    })),
  ]),
  stack: [
    [
      [
        {
          name: "stack-layers",
          span: 6,
          tone: "plate-1",
          draw: layers,
          label: `${profile.principle.title.en}. ${profile.layers.en.map((layer) => `${layer.label}: ${layer.technologies.join(", ")}.`).join(" ")}`,
        },
      ],
      {},
    ],
    [
      [
        {
          name: "stack-toolkit",
          span: 6,
          tone: "plate-2",
          draw: toolkit,
          label: `${TOOLKIT.map(({ title, items }) => `${title}: ${items.join(", ")}.`).join(" ")} Also: ${TOOLKIT_TEXT.join(", ")}.`,
        },
      ],
      {},
    ],
  ],
  education: [
    [
      [
        {
          name: "education",
          span: 4,
          tone: "plate-1",
          draw: degree,
          label: `${university.program.en}, ${university.school}, ${university.period.en}. GPA 3.84/4.00, Cum Laude.`,
        },
        {
          name: "award",
          span: 2,
          tone: "ink",
          draw: bronze,
          href: linkOf(bySlug("kripiku"), "github"),
          label: `${award.title.en}, ${award.subject}. ${award.detail.en}`,
        },
      ],
      {},
    ],
    [
      [
        {
          name: "copyrights",
          span: 2,
          tone: "plate-2",
          draw: copyrights,
          label: `Registered copyrights: ${recognition.copyrights.map((item) => `${item.subject} (${item.year})`).join(", ")}. Ministry of Law and Human Rights of Indonesia.`,
        },
        {
          name: "certifications",
          span: 4,
          tone: "plate-1",
          draw: certificates,
          label: `Training and certifications: ${credentials.items.map((item) => `${item.name.en} (${item.date.en})`).join("; ")}.`,
        },
      ],
      {},
    ],
  ],
  activity: activityCards(github),
};

// Semuanya dirender di memori lebih dulu; file lama baru diganti setelah tidak ada yang gagal.
const output = new Map();
const blocks = {};
for (const [section, rows] of Object.entries(SECTIONS)) {
  const parts = [];
  for (const [cards, options] of rows) {
    const { files, markup } = renderRow(cards, ASSET_BASE, options);
    for (const { file, content } of files) output.set(file, content);
    parts.push(markup);
  }
  // Tanpa spasi di antara kartu: persentase tiap baris berjumlah 100, jadi baris membungkus sendiri.
  blocks[section] = `<p align="center">${parts.join("")}</p>`;
}

// Branch output tidak boleh memicu deploy bila repo ini kelak dihubungkan ke Vercel.
output.set("vercel.json", `${JSON.stringify({ git: { deploymentEnabled: false } }, null, 2)}\n`);
output.set("README.md", "Generated by `.github/workflows/profile-activity.yml`. Do not edit this branch by hand.\n");

// --- README ---

const md = (value) => value.replaceAll("|", "\\|");
const bullets = (items) => items.map((item) => `- ${item}`).join("\n");
const details = (summary, body) => `<details>\n<summary>${escapeXml(summary)}</summary>\n\n${body}\n\n</details>`;

const projectDetail = (project) => {
  const stack = project.technologies.map((tech) => {
    const extra = project.techDetails?.[tech]?.en;
    return extra ? `${tech} (${extra})` : tech;
  });
  const links = [
    linkOf(project, "site") && `[Live site](${linkOf(project, "site")})`,
    linkOf(project, "github") && `[Source code](${linkOf(project, "github")})`,
    !linkOf(project, "github") && "Repository is private",
  ].filter(Boolean);
  return [
    `#### ${project.name}`,
    `${project.role.en}, ${project.period.en}`,
    `**${project.briefKind === "problem" ? "Problem" : "Context"}.** ${project.brief.en}`,
    `**Approach.** ${project.approach.en}`,
    bullets(project.highlights.en),
    project.outcome && `**Result.** ${project.outcome.en}`,
    `**Stack.** ${stack.join(", ")}`,
    links.join(", "),
  ]
    .filter(Boolean)
    .join("\n\n");
};

const repositoryDetail = (repository) => {
  const site = repository.homepage && URL.canParse(repository.homepage) && !UNREACHABLE_SITES.has(hostOf(repository.homepage));
  return [
    `#### ${repository.name}`,
    escapeMarkdown(repository.description),
    repository.languages.length > 0 && `**Languages.** ${repository.languages.join(", ")}`,
    [site && `[Live site](${repository.homepage})`, `[Source code](${repository.url})`].filter(Boolean).join(", "),
  ]
    .filter(Boolean)
    .join("\n\n");
};

/** Tanpa parameter `base`: angkanya hitungan asli komarev. Kotak abu-abu netral terbaca di kedua tema. */
const VIEWS = `<img src="https://komarev.com/ghpvc/?username=${USER}&style=flat-square&color=2e2e2e&label=Profile+views" align="right" alt="Profile views of ${fullName}">`;

const readme = `<!-- Dibuat otomatis oleh scripts/profile/build.mjs dari src/content dan GitHub API. Jangan disunting langsung. -->

${blocks.hero}

**${fullName}** is a ${profile.about.subHeadline.en.replace("Software Engineer", "software engineer")}

${VIEWS}Contact: [${profile.email}](mailto:${profile.email}), [LinkedIn](${profile.linkedin.href}), [CV&nbsp;(PDF)](${cvPath})${WEBSITE_URL ? `, [Website](${WEBSITE_URL})` : ""}

### Experience

${blocks.experience}

<a name="experience-details"></a>

${details(
  "Responsibilities in detail",
  [
    `**${solveitJob.title.en}**, Solveit Indonesia, ${solveitJob.period.en}`,
    solveitJob.summary.en,
    bullets(solveitJob.responsibilities.en),
    `**${kknJob.title.en}**, ${kknJob.organization.en}, ${kknJob.period.en}`,
    `${siradju.brief.en} ${siradju.approach.en}`,
    bullets([...siradju.highlights.en, siradju.outcome.en]),
  ].join("\n\n"),
)}

### Featured projects

${blocks.projects}

<a name="project-details"></a>

${details("Problem, role, stack, and result for each project", [...featured.map(projectDetail), ...featuredRepositories.map(repositoryDetail)].join("\n\n"))}

### Tech stack

${blocks.stack}

${details(
  "Full skill list",
  [
    "| Area | Skills |",
    "| --- | --- |",
    ...skillGroups.map((group) => `| ${md(group.title.en)} | ${md(group.items.map((item) => item.label.en).join(", "))} |`),
  ].join("\n"),
)}

${details("How I work", bullets(profile.principles.items.en.map((item) => `**${item.term}** ${item.detail}`)))}

### Education and recognition

${blocks.education}

${details(
  "Security training, earlier education, and languages",
  [
    credentials.program.en,
    ...education.slice(1).map((item) => `**${item.school}**, ${item.program.en}, ${item.period.en}. ${item.detail.en}`),
    `**Languages:** ${profile.languages.items.en.map((item) => `${item.term} (${item.detail.toLowerCase()})`).join(", ")}`,
  ].join("\n\n"),
)}

### GitHub activity

${blocks.activity}

<a name="activity-details"></a>

${details("Counts for every repository", activityDetails(github))}

${details("Recent activity with dates", recentDetails(github))}
`;

if (/[–—]/.test(readme)) throw new Error("README memuat em dash atau en dash");
if (/(?:\+?62|0)[\s.-]?8\d{2}[\s.-]?\d{4}[\s.-]?\d{3,4}/.test(readme)) throw new Error("README memuat nomor telepon");

await mkdir(stateDir, { recursive: true });
for (const file of await readdir(stateDir)) if (file.endsWith(".svg") && !output.has(file)) await rm(path.join(stateDir, file));
for (const [file, content] of output) await writeFile(path.join(stateDir, file), content);
await writeFile(path.join(ROOT, "README.md"), readme);
console.log(`README.md dan kartu di ${path.relative(ROOT, stateDir) || "."} selesai dibuat.`);
