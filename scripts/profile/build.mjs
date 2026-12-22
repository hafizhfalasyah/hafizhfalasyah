// Membangun README profil dan kartu bento statisnya dari `src/content`: `pnpm readme`.
// Kartu aktivitas GitHub dibuat terpisah oleh `activity.mjs` di GitHub Actions.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { credentials, recognition } from "../../src/content/credentials.ts";
import { education } from "../../src/content/education.ts";
import { experience } from "../../src/content/experience.ts";
import { profile } from "../../src/content/profile.ts";
import { projects } from "../../src/content/projects.ts";
import { skillGroups } from "../../src/content/skills.ts";
import { logoRects } from "../../src/lib/logo.ts";
import { ROOT, escapeXml, picture, renderRow, wrap } from "./svg.mjs";

const ASSET_DIR = ".github/assets";
const USER = profile.github.href.split("/").pop();
const ACTIVITY_BASE = `https://raw.githubusercontent.com/${USER}/${USER}/output`;

/** Isi dengan URL produksi setelah situs di-deploy; tombol "Website" lalu muncul sendiri. */
const WEBSITE_URL = null;

/**
 * Tautan di `src/content` yang tidak bisa dibuka pengunjung (diperiksa 2026-12-22), jadi tidak dipasang:
 * domain Govind Abra tidak lagi membuka situs aslinya, dan repo Mentorin privat.
 */
const UNREACHABLE = new Set(["https://www.govindabraenterprise.com", "https://github.com/hafizhfalasyah/mentorin"]);

const fullName = `${profile.name.first} ${profile.name.last}`;
const bySlug = (slug) => projects.find((project) => project.slug === slug);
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

// --- Bagian kartu ---

/** Warna teks di atas plate tinta terbalik terhadap warna di plate terang. */
const inks = (tone) =>
  tone === "ink"
    ? { main: { tone: "canvas" }, soft: { tone: "canvas", opacity: 0.74 } }
    : { main: { tone: "ink" }, soft: { tone: "ink-2" } };

const pad = (box) => (box.narrow ? 20 : 28);

/** Menumpuk blok teks dari atas. `gap` adalah jarak sebelum blok. */
function column(card, box, x = box.x + pad(box), width = box.width - pad(box) * 2) {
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

/** Tautan menempel di dasar kartu; saat pengukuran (tinggi 0) ia menambah tinggi. */
function footerLink(card, box, top, label, style) {
  const x = box.x + pad(box);
  const y = box.height > 0 ? box.y + box.height - pad(box) : top + 34;
  card.link(label, x, y, style);
  return Math.max(top, y) + pad(box) - 4;
}

// --- Hero ---

function hero(card, box) {
  const x = box.x + pad(box);
  const nameSize = box.narrow ? 56 : 94;
  const nameStyle = { font: "wide", size: nameSize, tracking: -0.02 };

  const mark = box.narrow ? 30 : 36;
  const unit = mark / 16;
  const markX = box.x + pad(box);
  const markY = box.y + pad(box);
  for (const rect of logoRects) {
    card.rect(markX + rect.x * unit, markY + rect.y * unit, rect.width * unit, rect.height * unit, "ink");
  }

  let y = markY + mark + (box.narrow ? 30 : 34) + nameSize * 0.73;
  card.rise(60, () => card.text(profile.name.first, x - 3, y, nameStyle));
  y += nameSize * 0.93;
  card.rise(160, () => card.text(profile.name.last, x - 3, y, nameStyle));

  const width = box.width - pad(box) * 2;
  let bottom = y + 22;
  card.rise(280, () => {
    bottom = card.paragraph(profile.role, x, bottom, width, { size: box.narrow ? 21 : 24, leading: 1.35 });
    bottom = card.paragraph(profile.location.en, x, bottom, width, { size: box.narrow ? 15 : 17, tone: "ink-2" });
    bottom = card.paragraph("Freelance at Solveit Indonesia since January 2024.", x, bottom + 16, width, {
      size: box.narrow ? 15 : 16,
      tone: "ink-2",
    });
    bottom = card.paragraph("Open to discussion and collaboration.", x, bottom, width, {
      size: box.narrow ? 15 : 16,
      tone: "ink-2",
    });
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
    const x = box.x + pad(box) - (box.narrow ? 0 : 6);
    const size = box.narrow ? 20 : 21;
    card.link(title, x, box.y + 34, { size, ...main });
    card.text(caption, x, box.y + 62, { size: 14, ...soft });
    return box.y + 76;
  };
}

// --- Pengalaman ---

function solveit(card, box) {
  const job = experience[0];
  const flow = column(card, box)
    .add(job.title.en, { font: "wide", size: box.narrow ? 24 : 26, leading: 1.15 })
    .add("Solveit Indonesia, freelance and remote", { size: 16 }, 8)
    .add(job.period.en, { font: "mono", size: 12.5, tone: "ink-2" }, 4)
    .space(12);
  const x = box.x + pad(box);
  for (const line of [
    "Delivered 5+ production-ready web applications for business, education, certification, and organization clients.",
    "Designed relational schemas and REST APIs with authentication and RBAC.",
    "Integrated Midtrans payments and RajaOngkir logistics.",
    "Deployed to VPS and shared hosting, and introduced PHPUnit tests.",
  ]) {
    const top = flow.y + 9;
    card.rect(x, top + 8, 6, 6, "ink");
    flow.space(card.paragraph(line, x + 18, top, box.width - pad(box) * 2 - 18, { size: 15.5, tone: "ink-2" }) - flow.y);
  }
  flow.add(job.technologies.join(", "), { font: "mono", size: 12.5, leading: 1.6 }, 18);
  return footerLink(card, box, flow.y, "Full responsibilities below", { size: 16 });
}

function kkn(card, box) {
  const job = experience[1];
  const flow = column(card, box)
    .add(job.title.en, { font: "wide", size: box.narrow ? 24 : 22, leading: 1.15 })
    .add("KKN community service program, Universitas Negeri Malang", { size: 15 }, 8)
    .add(job.period.en, { font: "mono", size: 12.5, tone: "ink-2" }, 6)
    .add(
      "Built SIRADJU, an offline desktop app that automates a village government's infrastructure budgeting. Handled alone, from requirements to handover.",
      { size: 15.5, tone: "ink-2" },
      16,
    )
    .add("Python, Tkinter, MySQL", { font: "mono", size: 12.5 }, 14);
  return footerLink(card, box, flow.y, "SIRADJU source code", { size: 16 });
}

// --- Proyek ---

const projectLabel = (project) => {
  if (linkOf(project, "site")) return `Live site: ${new URL(linkOf(project, "site")).hostname.replace("www.", "")}`;
  return linkOf(project, "github") ? "Source on GitHub" : "Private repository, read the details";
};

function projectCard(project) {
  const copy = PROJECT_CARDS[project.slug];
  return (card, box) => {
    const { main, soft } = inks(copy.tone);
    const flow = column(card, box)
      .add(project.name, { font: "wide", size: box.narrow ? 26 : 28, leading: 1.12, ...main })
      .add(project.role.en.replace(", Solveit Indonesia", " at Solveit Indonesia"), { size: 14.5, ...main }, 12)
      .add(project.period.en, { font: "mono", size: 12.5, ...soft }, 4)
      .add(copy.problem, { size: 16, ...soft }, 18)
      .add("Result", { size: 14, ...main }, 16)
      .add(copy.result, { size: 16, ...soft }, 2)
      .add(copy.stack, { font: "mono", size: 12.5, leading: 1.6, ...main }, 18);
    return footerLink(card, box, flow.y, projectLabel(project), { size: 16, ...main });
  };
}

// --- Lapisan teknologi ---

const LAYER_TONES = ["ink", "plate-3", "plate-2", "canvas"];

/** Lapisan pertama di data (model data) adalah fondasi, jadi digambar paling bawah dan muncul lebih dulu. */
function layers(card, box) {
  const flow = column(card, box)
    .add(profile.principle.title.en, { font: "wide", size: box.narrow ? 23 : 28, leading: 1.15 })
    .add(profile.principle.body.en, { size: 16, tone: "ink-2" }, 8);

  const stack = profile.layers.en;
  const step = box.narrow ? 8 : 38;
  const labelWidth = box.narrow ? 0 : 170;
  const techStyle = { font: "mono", size: 12.5 };

  let y = flow.y + 22;
  for (let index = stack.length - 1; index >= 0; index -= 1) {
    const layer = stack[index];
    const inset = index * step;
    const x = box.x + (box.narrow ? 12 : 28) + inset;
    const width = box.width - (box.narrow ? 24 : 56) - inset * 2;
    const inner = width - 36 - labelWidth;
    const tone = LAYER_TONES[index];
    const { main } = inks(tone);
    const techLines = wrap(layer.technologies.join(", "), techStyle, inner);
    const textHeight = techLines.length * 20 + (box.narrow ? 26 : 0);
    const height = Math.max(box.narrow ? 64 : 58, textHeight + 24);
    const top = y;
    card.rise((index + 1) * 110, () => {
      card.rect(x, top, width, height, tone);
      let textY = top + (height - textHeight) / 2;
      card.text(layer.label, x + 18, box.narrow ? textY + 17 : top + height / 2 + 6, { size: 17, ...main });
      if (box.narrow) textY += 26;
      techLines.forEach((line, row) => {
        card.text(line, x + 18 + labelWidth, textY + row * 20 + 15, { ...techStyle, ...main });
      });
    });
    y += height + 4;
  }
  return y - 4 + pad(box);
}

const TOOLKIT = [
  ["Languages", groupLabels("Programming languages")],
  ["Tools and DevOps", groupLabels("Tools and DevOps")],
  ["Integrations", groupLabels("Third-party integration")],
];

function toolkit(card, box) {
  const top = box.y + pad(box);
  const inner = box.width - pad(box) * 2;
  const columnWidth = box.narrow ? inner : (inner - 48) / 3;
  let x = box.x + pad(box);
  let y = top;
  let bottom = top;
  for (const [title, items] of TOOLKIT) {
    let next = card.paragraph(title, x, y, columnWidth, { size: 16 });
    next = card.paragraph(items.join(", "), x, next + 8, columnWidth, {
      font: "mono",
      size: 12.5,
      leading: 1.7,
      tone: "ink-2",
    });
    bottom = Math.max(bottom, next);
    if (box.narrow) y = next + 18;
    else x += columnWidth + 24;
  }
  return bottom + pad(box);
}

// --- Pendidikan, penghargaan, sertifikasi ---

const university = education[0];
const award = recognition.award;

function degree(card, box) {
  const flow = column(card, box)
    .add("3.84/4.00", { font: "wide", size: box.narrow ? 42 : 64, leading: 1.05, tracking: -0.02 })
    .add("GPA, graduated Cum Laude", { size: 16, tone: "ink-2" }, 4)
    .add(university.program.en, { size: box.narrow ? 19 : 22, leading: 1.3 }, 22)
    .add(university.school, { size: 16, tone: "ink-2" }, 6)
    .add(university.period.en, { font: "mono", size: 12.5, tone: "ink-2" }, 6);
  return flow.y + pad(box);
}

function bronze(card, box) {
  const { main, soft } = inks("ink");
  const flow = column(card, box)
    .add(award.title.en, { font: "wide", size: box.narrow ? 34 : 30, leading: 1.1, ...main })
    .add(award.subject, { size: 17, leading: 1.35, ...main }, 14)
    .add('Theme "Technology for Society". Received with the team for Kripiku.', { size: 15, ...soft }, 12)
    .add("May 2024", { font: "mono", size: 12.5, ...soft }, 14);
  return footerLink(card, box, flow.y, "Kripiku source code", { size: 15, ...main });
}

function copyrights(card, box) {
  const flow = column(card, box).add("Registered copyrights", { font: "wide", size: box.narrow ? 23 : 21, leading: 1.2 });
  for (const item of recognition.copyrights) {
    flow.add(item.subject, { size: 16 }, 14).add(`Registered ${item.year}`, { font: "mono", size: 12.5, tone: "ink-2" }, 2);
  }
  flow.add("Ministry of Law and Human Rights of Indonesia", { size: 14, tone: "ink-2" }, 16);
  return flow.y + pad(box);
}

const CERTIFICATE_ISSUERS = ["Course-Net Indonesia, MSIB Batch 7", "Talenta AI Indonesia with Microsoft", "Cisco Networking Academy"];
const CERTIFICATE_NAMES = ["Cyber Security Specialist", credentials.items[1].name.en, "IT Essentials"];
const CERTIFICATE_DATES = ["September - December 2024", "June 2024", "May 2023"];

function certificates(card, box) {
  const flow = column(card, box).add("Training and certifications", {
    font: "wide",
    size: box.narrow ? 23 : 21,
    leading: 1.2,
  });
  CERTIFICATE_NAMES.forEach((name, index) => {
    flow
      .add(name, { size: 16, leading: 1.35 }, 16)
      .add(CERTIFICATE_ISSUERS[index], { size: 14.5, tone: "ink-2" }, 2)
      .add(CERTIFICATE_DATES[index], { font: "mono", size: 12.5, tone: "ink-2" }, 2);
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
  projects: [featured.slice(0, 2), featured.slice(2)].map((pair) => [
    pair.map((project) => ({
      name: `project-${project.slug}`,
      span: 3,
      tone: PROJECT_CARDS[project.slug].tone,
      draw: projectCard(project),
      href: linkOf(project, "site") ?? linkOf(project, "github") ?? "#user-content-project-details",
      label: summaryOf(project),
    })),
    {},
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
          label: TOOLKIT.map(([title, items]) => `${title}: ${items.join(", ")}.`).join(" "),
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
};

await rm(path.join(ROOT, ASSET_DIR), { recursive: true, force: true });
await mkdir(path.join(ROOT, ASSET_DIR), { recursive: true });

const blocks = {};
for (const [section, rows] of Object.entries(SECTIONS)) {
  const markup = [];
  for (const [cards, options] of rows) {
    for (const { file, content } of renderRow(cards, options)) {
      await writeFile(path.join(ROOT, ASSET_DIR, file), content);
    }
    markup.push(...cards.map((card) => picture(card, ASSET_DIR)));
  }
  // Tanpa spasi di antara kartu: persentase tiap baris berjumlah 100, jadi baris membungkus sendiri.
  blocks[section] = `<p align="center">${markup.join("")}</p>`;
}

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

const activityAlt = `GitHub contribution calendar of ${fullName}, refreshed daily`;
const activity = `<p align="center">${picture({ name: "activity", span: 6, label: activityAlt, href: profile.github.href }, ACTIVITY_BASE)}</p>`;

const readme = `<!-- Dibuat oleh scripts/profile/build.mjs dari src/content (pnpm readme). Jangan disunting langsung. -->

${blocks.hero}

**${fullName}** is a ${profile.about.subHeadline.en.replace("Software Engineer", "software engineer")}

Contact: [${profile.email}](mailto:${profile.email}), [LinkedIn](${profile.linkedin.href}), [CV&nbsp;(PDF)](${cvPath})${WEBSITE_URL ? `, [Website](${WEBSITE_URL})` : ""}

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

${details("Problem, role, stack, and result for each project", featured.map(projectDetail).join("\n\n"))}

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

${activity}
`;

if (/[–—]/.test(readme)) throw new Error("README memuat em dash atau en dash");
if (/(?:\+?62|0)[\s.-]?8\d{2}[\s.-]?\d{4}[\s.-]?\d{3,4}/.test(readme)) throw new Error("README memuat nomor telepon");

await writeFile(path.join(ROOT, "README.md"), readme);
console.log(`README.md dan ${ASSET_DIR} diperbarui.`);
