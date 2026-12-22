// Kartu dan rincian aktivitas GitHub. Datanya sudah disaring oleh `github.mjs`.

import { profile } from "../../src/content/profile.ts";
import { SIZE, column, pad } from "./layout.mjs";
import { cleanText, listText, measure } from "./svg.mjs";

const PRIVATE = "private repositories";

const TYPES = [
  ["commits", "Commits"],
  ["pushes", "Pushes"],
  ["pullRequests", "Pull requests"],
  ["reviews", "Reviews"],
  ["issues", "Issues"],
];

const shortDate = (day) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(day));

/** Judul dari GitHub ditampilkan apa adanya, bukan sebagai Markdown atau HTML. */
export const escapeMarkdown = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/[\\`*_[\]|#~@]/g, (char) => (char === "@" ? "@<!-- -->" : `\\${char}`));

// --- Kalender ---

const LEVELS = [null, 0.3, 0.5, 0.75, 1];

const squarePath = (x, y, size) => `M${x.toFixed(1)} ${y.toFixed(1)}h${size.toFixed(1)}v${size.toFixed(1)}h-${size.toFixed(1)}z`;

function squares(card, level, d) {
  if (!d) return;
  if (LEVELS[level] === null) card.path(d, "plate-3", 0.7);
  else card.path(d, "ink", LEVELS[level]);
}

const drawCalendar = (github) => (card, box) => {
  const { calendar, publicRepositories, updatedAt } = github;
  const left = box.x + pad(box);
  const right = box.x + box.width - pad(box);
  const top = box.y + pad(box);
  const weeks = box.narrow ? calendar.weeks.slice(-26) : calendar.weeks;

  const totalWidth = card.text(String(calendar.total), left, top + 30, { font: "wide", size: 40 });
  const repositories = `${publicRepositories} public repositories`;
  let gridTop;
  if (box.narrow) {
    card.text("contributions in the last 12 months", left, top + 58, { size: SIZE.body });
    card.text(repositories, left, top + 81, { size: SIZE.body, tone: "ink-2" });
    gridTop = top + 126;
  } else {
    card.text("contributions in the last 12 months", left + totalWidth + 12, top + 30, { size: 17 });
    card.text(repositories, right, top + 30, { size: SIZE.body, tone: "ink-2", anchor: "end" });
    gridTop = top + 80;
  }

  const gap = 3;
  const step = (right - left + gap) / weeks.length;
  const size = step - gap;

  let labelledUntil = -1;
  weeks.forEach((week, index) => {
    const start = new Date(week.start);
    const first = week.levels.map((_, day) => new Date(start.getTime() + day * 864e5)).find((day) => day.getUTCDate() === 1);
    if (!first || index <= labelledUntil || index >= weeks.length - 2) return;
    const month = first.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    card.text(month, left + index * step, gridTop - 10, { font: "mono", size: 11, tone: "ink-2" });
    labelledUntil = index + 2;
  });

  // Muncul dari kiri ke kanan mengikuti arah waktu, per kelompok lima minggu.
  for (let from = 0; from < weeks.length; from += 5) {
    const paths = LEVELS.map(() => "");
    weeks.slice(from, from + 5).forEach((week, offset) => {
      const row = new Date(week.start).getUTCDay();
      week.levels.forEach((level, day) => {
        paths[level] += squarePath(left + (from + offset) * step, gridTop + (row + day) * step, size);
      });
    });
    card.rise(from * 9, () => paths.forEach((d, level) => squares(card, level, d)));
  }

  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  const updated = `Updated ${day.format(new Date(updatedAt))}, ${time.format(new Date(updatedAt))} WIB`;
  let y = gridTop + 7 * step + 25;
  card.text(updated, left, y, { size: SIZE.small, tone: "ink-2" });
  if (box.narrow) {
    y += 21;
    card.text("Grid shows the last 6 months", left, y, { size: SIZE.small, tone: "ink-2" });
  } else {
    const start = right - LEVELS.length * 15 - 36;
    card.text("Less", start - 8, y, { size: SIZE.small, tone: "ink-2", anchor: "end" });
    LEVELS.forEach((_, level) => squares(card, level, squarePath(start + level * 15, y - 10, 11)));
    card.text("More", right, y, { size: SIZE.small, tone: "ink-2", anchor: "end" });
  }
  return y + pad(box) - 4;
};

// --- Rincian per jenis ---

const SHOWN = 3;

function breakdown({ total, repositories, private: hidden }) {
  if (total === 0) return "None in this period";
  const more = repositories.length - SHOWN;
  const parts = [
    ...repositories.slice(0, SHOWN).map((item) => `${item.name} ${item.count}`),
    more > 0 && `${more} more`,
    hidden > 0 && `${PRIVATE} ${hidden}`,
  ];
  return listText(parts.filter(Boolean));
}

const drawBreakdown = (github) => (card, box) => {
  const flow = column(card, box)
    .add("Activity by repository", { font: "wide", size: SIZE.subtitle, leading: 1.2 })
    .add(`${shortDate(github.period.from)} - ${shortDate(github.period.to)}`, { font: "mono", size: SIZE.mono, leading: 1.6, tone: "ink-2" }, 6)
    .space(18);
  const x = box.x + pad(box);
  const numberStyle = { font: "wide", size: 23 };
  const offset = Math.max(box.narrow ? 72 : 88, ...TYPES.map(([key]) => measure(String(github.activity[key].total), numberStyle) + 18));
  // Di kartu sempit daftar repo memakai lebar penuh, di bawah angkanya.
  const listOffset = box.narrow ? 0 : offset;
  let { y } = flow;
  for (const [key, title] of TYPES) {
    const item = github.activity[key];
    card.text(String(item.total), x, y + 19, numberStyle);
    const bottom = card.paragraph(title, x + offset, y, box.width - pad(box) * 2 - offset, { size: 17 });
    y = card.paragraph(breakdown(item), x + listOffset, bottom + 2, box.width - pad(box) * 2 - listOffset, {
      font: "mono",
      size: SIZE.mono,
      leading: 1.6,
      tone: "ink-2",
    });
    y += 16;
  }
  return y - 16 + pad(box);
};

// --- Aktivitas terbaru ---

const RECENT_TEXT = {
  push: (entry, repository) => `${entry.count === 1 ? "Pushed once" : `Pushed ${entry.count} times`} to ${repository}`,
  pullRequest: (_, repository) => `Opened a pull request in ${repository}`,
  review: (_, repository) => `Reviewed a pull request in ${repository}`,
  issue: (_, repository) => `Opened an issue in ${repository}`,
  repository: (_, repository) => `Created ${repository}`,
};

const drawRecent = (github) => (card, box) => {
  const flow = column(card, box).add("Recent activity", { font: "wide", size: SIZE.subtitle, leading: 1.2 }).space(2);
  const seen = new Set();
  for (const entry of github.recent) {
    const line = `${shortDate(entry.date)}|${RECENT_TEXT[entry.type](entry, entry.repository)}`;
    if (seen.has(line)) continue;
    if (seen.size === 5) break;
    seen.add(line);
    const [date, text] = line.split("|");
    flow.add(date, { font: "mono", size: SIZE.mono, tone: "ink-2" }, 14).add(text, { size: SIZE.body, leading: 1.35 }, 2);
  }
  return flow.y + pad(box);
};

// --- Susunan ---

export function activityCards(github) {
  const total = `${github.calendar.total} contributions in the last 12 months`;
  return [
    [
      [
        {
          name: "activity",
          span: 6,
          tone: "plate-1",
          draw: drawCalendar(github),
          href: profile.github.href,
          label: `${total}, ${github.publicRepositories} public repositories.`,
          alt: "GitHub contribution calendar for the last 12 months, with the total and the time of the last update",
        },
      ],
      {},
    ],
    [
      [
        {
          name: "activity-breakdown",
          span: 4,
          tone: "plate-2",
          draw: drawBreakdown(github),
          href: "#user-content-activity-details",
          label: TYPES.map(([key, title]) => `${title}: ${github.activity[key].total}. ${breakdown(github.activity[key])}.`).join(" ").replaceAll("\u00a0", " "),
          alt: "Commits, pushes, pull requests, reviews, and issues with their repositories. The full table follows below.",
        },
        {
          name: "activity-recent",
          span: 2,
          tone: "plate-1",
          draw: drawRecent(github),
          href: "#user-content-activity-details",
          label: "Recent activity with dates",
          alt: "Recent activity with dates. The full list follows below.",
        },
      ],
      {},
    ],
  ];
}

export function activityDetails(github) {
  const names = [...new Set(TYPES.flatMap(([key]) => github.activity[key].repositories.map((item) => item.name)))];
  const countOf = (key, name) => github.activity[key].repositories.find((item) => item.name === name)?.count ?? 0;
  const row = (title, value) => `| ${title} | ${TYPES.map(([key]) => value(key)).join(" | ")} |`;
  return [
    [
      `| Repository | ${TYPES.map(([, title]) => title).join(" | ")} |`,
      `| --- |${" ---: |".repeat(TYPES.length)}`,
      ...names.map((name) => row(`[${name}](${profile.github.href}/${name})`, (key) => countOf(key, name))),
      row(PRIVATE, (key) => github.activity[key].private),
      row("**Total**", (key) => `**${github.activity[key].total}**`),
    ].join("\n"),
    github.unspecifiedPrivate > 0 &&
      `GitHub also reports ${github.unspecifiedPrivate} private contributions without saying which type they are.`,
    `Rolling 12 months; the exact period and the time of the last update are on the cards above. Work in private and company repositories is counted together as "${PRIVATE}", without names.`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function recentDetails(github) {
  return github.recent
    .map((entry) => {
      const text = RECENT_TEXT[entry.type](entry, `[${entry.repository}](${profile.github.href}/${entry.repository})`);
      const linked = entry.url ? text.replace(/a pull request|an issue/, (match) => `[${match}](${entry.url})`) : text;
      return `- ${shortDate(entry.date)}: ${linked}${entry.title ? `, "${escapeMarkdown(cleanText(entry.title))}"` : ""}`;
    })
    .join("\n");
}
