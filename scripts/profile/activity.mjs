// Kartu aktivitas GitHub dari GraphQL API. Dijalankan GitHub Actions, hasilnya masuk branch `output`.
// Pemakaian: GITHUB_TOKEN=... node scripts/profile/activity.mjs <folder keluaran>

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { profile } from "../../src/content/profile.ts";
import { renderRow } from "./svg.mjs";

const [outDir] = process.argv.slice(2);
const token = process.env.GITHUB_TOKEN;
if (!outDir || !token) throw new Error("Perlu folder keluaran sebagai argumen dan GITHUB_TOKEN.");

const login = profile.github.href.split("/").pop();
const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "User-Agent": "profile-cards" },
  body: JSON.stringify({
    query: `query ($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks { contributionDays { date contributionLevel } }
          }
        }
        repositories(privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false) { totalCount }
      }
    }`,
    variables: { login },
  }),
});
const body = await response.json();
// Gagal keras: branch output tetap memuat kartu terakhir yang benar.
if (!response.ok || body.errors || !body.data?.user) {
  throw new Error(`GitHub API gagal: ${response.status} ${JSON.stringify(body.errors ?? body.message)}`);
}

const { contributionsCollection, repositories } = body.data.user;
const { totalContributions, weeks } = contributionsCollection.contributionCalendar;

const now = new Date();
const format = (date, options) => new Intl.DateTimeFormat("en-GB", options).format(date);
const updated = `${format(now, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })}, ${format(now, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" })} WIB`;

const LEVELS = {
  NONE: null,
  FIRST_QUARTILE: 0.3,
  SECOND_QUARTILE: 0.5,
  THIRD_QUARTILE: 0.75,
  FOURTH_QUARTILE: 1,
};

function square(card, x, y, size, level) {
  if (LEVELS[level] === null) card.rect(x, y, size, size, "plate-3", 0.7);
  else card.rect(x, y, size, size, "ink", LEVELS[level]);
}

function draw(card, box) {
  const pad = box.narrow ? 16 : 24;
  const left = box.x + pad;
  const right = box.x + box.width - pad;
  const shown = box.narrow ? weeks.slice(-26) : weeks;

  const total = String(totalContributions);
  const totalWidth = card.text(total, left, box.y + pad + 30, { font: "wide", size: 40 });
  const repos = `${repositories.totalCount} public repositories`;
  let top;
  if (box.narrow) {
    card.text("contributions in the last 12 months", left, box.y + pad + 56, { size: 15 });
    card.text(repos, left, box.y + pad + 78, { size: 15, tone: "ink-2" });
    top = box.y + pad + 122;
  } else {
    card.text("contributions in the last 12 months", left + totalWidth + 12, box.y + pad + 30, { size: 17 });
    card.text(repos, right, box.y + pad + 30, { size: 15, tone: "ink-2", anchor: "end" });
    top = box.y + pad + 78;
  }

  const step = (box.width - pad * 2) / shown.length;
  const size = step - 3;
  let labelledUntil = -1;
  shown.forEach((week, column) => {
    const first = week.contributionDays[0];
    const startsMonth = week.contributionDays.find((day) => day.date.endsWith("-01"));
    if (startsMonth && column > labelledUntil && column < shown.length - 2) {
      const month = new Date(`${startsMonth.date}T00:00:00Z`).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
      card.text(month, left + column * step, top - 10, { font: "mono", size: box.narrow ? 11 : 10, tone: "ink-2" });
      labelledUntil = column + 2;
    }
    const offset = new Date(`${first.date}T00:00:00Z`).getUTCDay();
    week.contributionDays.forEach((day, row) => {
      square(card, left + column * step, top + (offset + row) * step, size, day.contributionLevel);
    });
  });

  let y = top + 7 * step + 22;
  card.text(`Updated ${updated}`, left, y, { size: 13, tone: "ink-2" });
  if (box.narrow) {
    card.text("Grid: last 6 months", left, y + 20, { size: 13, tone: "ink-2" });
    y += 20;
  } else {
    const legend = Object.keys(LEVELS);
    const start = right - legend.length * 15 - 34;
    card.text("Less", start - 8, y, { size: 13, tone: "ink-2", anchor: "end" });
    legend.forEach((level, index) => square(card, start + index * 15, y - 10, 11, level));
    card.text("More", right, y, { size: 13, tone: "ink-2", anchor: "end" });
  }
  return y + pad - 2;
}

const label = `${totalContributions} GitHub contributions in the last 12 months, ${repositories.totalCount} public repositories. Updated ${updated}.`;
const files = renderRow([{ name: "activity", span: 6, tone: "plate-1", label, draw }]);

await mkdir(outDir, { recursive: true });
for (const { file, content } of files) await writeFile(path.join(outDir, file), content);

// Branch output tidak boleh memicu deploy bila repo ini kelak dihubungkan ke Vercel.
await writeFile(path.join(outDir, "vercel.json"), `${JSON.stringify({ git: { deploymentEnabled: false } }, null, 2)}\n`);
await writeFile(
  path.join(outDir, "README.md"),
  "Generated by `.github/workflows/profile-activity.yml`. Do not edit this branch by hand.\n",
);
console.log(label);
