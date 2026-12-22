// Mengambil aktivitas GitHub dan menyimpannya sebagai data yang aman untuk publik di folder state
// (isi branch `output`): `data.json` untuk kartu dan README, `pushes.json` untuk riwayat push.
// Pemakaian: GITHUB_TOKEN=... node scripts/profile/github.mjs [folder state]
//
// Aturan privasi: nama repo hanya disimpan bila repo itu publik DAN milik akun ini. Repo privat dan repo
// milik akun lain (termasuk perusahaan, walau publik) hanya dihitung. Penyaringan terjadi di sini,
// sebelum apa pun ditulis atau dicetak.

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { profile } from "../../src/content/profile.ts";
import { STATE_DIR } from "./state.mjs";

const stateDir = path.resolve(process.argv[2] ?? STATE_DIR);
const login = profile.github.href.split("/").pop();
/** Token pribadi bersifat opsional: hanya dengannya push ke repo privat bisa ikut dihitung. */
let personalToken = process.env.PROFILE_STATS_TOKEN;
let token = personalToken || process.env.GITHUB_TOKEN;

const FEATURED_TOPIC = "featured";
const RECENT_LIMIT = 12;
const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

const readJson = async (file) => JSON.parse(await readFile(path.join(stateDir, file), "utf8"));
const writeJson = (file, data) => writeFile(path.join(stateDir, file), `${JSON.stringify(data, null, 1)}\n`);
const localDay = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(iso));
const hash = (value) => createHash("sha256").update(value).digest("hex").slice(0, 16);

// --- API ---

async function request(url, options = {}, attempt = 1) {
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "profile-readme" };
  try {
    const response = await fetch(url, { ...options, headers, signal: AbortSignal.timeout(20_000) });
    if (response.status >= 500 || response.status === 429) throw new Error(`status ${response.status}`);
    return response;
  } catch (error) {
    if (attempt === 3) throw new Error(`GitHub API gagal: ${error.message}`, { cause: error });
    await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    return request(url, options, attempt + 1);
  }
}

const REPOSITORY = "repository { name isPrivate owner { login } }";
const byRepository = (field) =>
  `${field}ContributionsByRepository(maxRepositories: 100) { ${REPOSITORY} contributions { totalCount } }`;

const QUERY = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { totalContributions weeks { contributionDays { date contributionLevel } } }
      restrictedContributionsCount
      totalCommitContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalIssueContributions
      ${["commit", "pullRequest", "pullRequestReview", "issue"].map(byRepository).join("\n")}
      pullRequestContributions(first: 50) { nodes { occurredAt pullRequest { title url ${REPOSITORY} } } }
      pullRequestReviewContributions(first: 50) { nodes { occurredAt pullRequest { title url ${REPOSITORY} } } }
      issueContributions(first: 50) { nodes { occurredAt issue { title url ${REPOSITORY} } } }
      repositoryContributions(first: 50) { nodes { occurredAt ${REPOSITORY} } }
    }
    repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes {
        name url description homepageUrl isPrivate isFork pushedAt
        owner { login }
        languages(first: 4, orderBy: { field: SIZE, direction: DESC }) { nodes { name } }
        repositoryTopics(first: 20) { nodes { topic { name } } }
      }
    }
  }
}`;

async function fetchUser() {
  const response = await request("https://api.github.com/graphql", {
    method: "POST",
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  const body = await response.json();
  const user = body.data?.user;
  // Pesan galat API bisa memuat nama repo, jadi hanya tipenya yang dicetak.
  if (!response.ok || body.errors || !user) {
    throw new Error(`GraphQL gagal: ${response.status} ${(body.errors ?? []).map((error) => error.type).join(", ")}`);
  }
  const { weeks } = user.contributionsCollection.contributionCalendar;
  if (weeks.length < 52 || user.repositories.nodes.length === 0) throw new Error("GraphQL mengembalikan data yang tidak lengkap");
  return user;
}

/** Push setahun terakhir satu repo publik. Repo yang sudah tidak terbuka dilewati; riwayatnya tetap tersimpan. */
async function fetchRepositoryPushes({ owner, name }) {
  const pushes = [];
  let url = `https://api.github.com/repos/${owner.login}/${name}/activity?actor=${login}&time_period=year&per_page=100`;
  while (url) {
    const response = await request(url);
    if (response.status === 404) return pushes;
    if (!response.ok) throw new Error(`Aktivitas repo gagal: ${response.status}`);
    for (const item of await response.json()) {
      if (item.activity_type !== "push" && item.activity_type !== "force_push") continue;
      pushes.push({ owner, name, isPrivate: false, ref: item.ref, head: item.after, at: item.timestamp });
    }
    url = response.headers.get("link")?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
  }
  return pushes;
}

/** Events API: paling banyak 300 event dari 30 hari terakhir. */
async function fetchEventPushes() {
  const pushes = [];
  for (let page = 1; page <= 3; page += 1) {
    const response = await request(`https://api.github.com/users/${login}/events?per_page=100&page=${page}`);
    if (!response.ok) throw new Error(`Events API gagal: ${response.status}`);
    const events = await response.json();
    for (const event of events) {
      if (event.type !== "PushEvent" || (!event.public && !personalToken)) continue;
      const [owner, name] = event.repo.name.split("/");
      pushes.push({ owner: { login: owner }, name, isPrivate: !event.public, ref: event.payload.ref, head: event.payload.head, at: event.created_at });
    }
    if (events.length < 100) break;
  }
  return pushes;
}

// --- Penyaringan ---

const isVisible = (repository) => !repository.isPrivate && repository.owner.login.toLowerCase() === login.toLowerCase();

/** `{ total, repositories, private }`: repo yang tidak boleh tampil hanya menyumbang angka. */
function summarize(total, counts) {
  const repositories = [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return { total, repositories, private: total - repositories.reduce((sum, item) => sum + item.count, 0) };
}

const summarizeContributions = (total, groups) =>
  summarize(total, groups.filter((group) => isVisible(group.repository)).map((group) => [group.repository.name, group.contributions.totalCount]));

/**
 * Riwayat push tanpa duplikat. Kunci berasal dari repo, ref, dan SHA, sehingga push yang sama dari Events API
 * dan dari aktivitas repo hanya tercatat sekali. Repo tersembunyi disimpan sebagai hash dan tanggal saja.
 */
function mergePushes(history, incoming, from) {
  const merged = new Map(history.map((push) => [push.key, push]));
  for (const push of incoming) {
    const key = hash(`${push.owner.login}/${push.name}|${push.ref}|${push.head}`.toLowerCase());
    if (merged.has(key)) continue;
    merged.set(key, isVisible(push) ? { key, at: push.at, repository: push.name } : { key, at: localDay(push.at) });
  }
  return [...merged.values()]
    .filter((push) => localDay(push.at) >= from)
    .sort((a, b) => b.at.localeCompare(a.at) || a.key.localeCompare(b.key));
}

function summarizePushes(pushes) {
  const counts = new Map();
  for (const { repository } of pushes) if (repository) counts.set(repository, (counts.get(repository) ?? 0) + 1);
  return summarize(pushes.length, counts);
}

function recentActivity(collection, pushes, hiddenNames) {
  const entries = [];
  const pushDays = new Map();
  for (const { repository, at } of pushes) {
    if (!repository) continue;
    const id = `${repository} ${localDay(at)}`;
    const entry = pushDays.get(id);
    if (entry) entry.count += 1;
    else pushDays.set(id, { type: "push", repository, at, count: 1 });
  }
  entries.push(...pushDays.values());

  const add = (type, nodes, subject) => {
    for (const node of nodes) {
      const item = subject ? node[subject] : node;
      if (!isVisible(item.repository)) continue;
      entries.push({ type, repository: item.repository.name, at: node.occurredAt, title: item.title, url: item.url });
    }
  };
  add("pullRequest", collection.pullRequestContributions.nodes, "pullRequest");
  add("review", collection.pullRequestReviewContributions.nodes, "pullRequest");
  add("issue", collection.issueContributions.nodes, "issue");
  add("repository", collection.repositoryContributions.nodes);

  // Judul PR atau issue publik bisa saja menyebut repo atau organisasi yang tidak boleh tampil.
  const mentionsHidden = (title) => hiddenNames.some((name) => title.toLowerCase().includes(name.toLowerCase()));

  return entries
    .map(({ title, ...entry }) => (title && !mentionsHidden(title) ? { ...entry, title } : entry))
    .sort((a, b) => b.at.localeCompare(a.at) || a.type.localeCompare(b.type))
    .slice(0, RECENT_LIMIT)
    .map(({ at, ...entry }) => ({ date: localDay(at), ...entry }));
}

// --- Data ---

async function collect() {
  const user = await fetchUser();
  const collection = user.contributionsCollection;
  const groups = {
    commits: collection.commitContributionsByRepository,
    pullRequests: collection.pullRequestContributionsByRepository,
    reviews: collection.pullRequestReviewContributionsByRepository,
    issues: collection.issueContributionsByRepository,
  };
  const contributed = Object.values(groups).flat().map((group) => group.repository);
  const known = new Map([...user.repositories.nodes, ...contributed].map((item) => [`${item.owner.login}/${item.name}`, item]));
  const visibleNames = new Set([...known.values()].filter(isVisible).map((item) => item.name));
  const hiddenNames = [...known.values()]
    .filter((item) => !isVisible(item))
    .flatMap((item) => (item.owner.login.toLowerCase() === login.toLowerCase() ? [item.name] : [item.name, item.owner.login]))
    .filter((name) => !visibleNames.has(name));

  const incoming = await Promise.all([
    fetchEventPushes(),
    ...[...known.values()].filter((item) => !item.isPrivate).map(fetchRepositoryPushes),
  ]);

  const { weeks, totalContributions } = collection.contributionCalendar;
  const days = weeks.flatMap((week) => week.contributionDays);
  const period = { from: days[0].date, to: days.at(-1).date };
  const history = await readJson("pushes.json").catch(() => []);
  const pushes = mergePushes(history, incoming.flat(), period.from);

  const data = {
    period,
    calendar: {
      total: totalContributions,
      weeks: weeks.map((week) => ({
        start: week.contributionDays[0].date,
        levels: week.contributionDays.map((day) => LEVELS.indexOf(day.contributionLevel)),
      })),
    },
    publicRepositories: user.repositories.nodes.filter((item) => !item.isFork).length,
    activity: {
      commits: summarizeContributions(collection.totalCommitContributions, groups.commits),
      pushes: summarizePushes(pushes),
      pullRequests: summarizeContributions(collection.totalPullRequestContributions, groups.pullRequests),
      reviews: summarizeContributions(collection.totalPullRequestReviewContributions, groups.reviews),
      issues: summarizeContributions(collection.totalIssueContributions, groups.issues),
    },
    /** Kontribusi privat yang GitHub laporkan tanpa jenisnya. */
    unspecifiedPrivate: collection.restrictedContributionsCount,
    recent: recentActivity(collection, pushes, hiddenNames),
    featured: user.repositories.nodes
      .filter((item) => isVisible(item) && item.repositoryTopics.nodes.some(({ topic }) => topic.name === FEATURED_TOPIC))
      .map((item) => ({
        name: item.name,
        url: item.url,
        description: item.description,
        homepage: item.homepageUrl || null,
        languages: item.languages.nodes.map((language) => language.name),
        updated: localDay(item.pushedAt),
      })),
  };
  return { data, pushes };
}

const previous = await readJson("data.json").catch(() => null);
try {
  if (personalToken && process.env.GITHUB_TOKEN && (await request("https://api.github.com/user")).status === 401) {
    console.log("::warning::PROFILE_STATS_TOKEN tidak berlaku lagi. Push ke repo privat tidak ikut diperbarui.");
    personalToken = undefined;
    token = process.env.GITHUB_TOKEN;
  }
  if (!token) throw new Error("GITHUB_TOKEN belum diisi");
  const { data, pushes } = await collect();

  // Waktu pembaruan hanya maju bila datanya berubah atau harinya berganti, agar tidak ada commit kosong tiap jam.
  const now = new Date().toISOString();
  const { updatedAt, ...previousData } = previous ?? {};
  const unchanged = JSON.stringify(previousData) === JSON.stringify(data) && localDay(updatedAt) === localDay(now);

  await mkdir(stateDir, { recursive: true });
  await writeJson("data.json", { ...data, updatedAt: unchanged ? updatedAt : now });
  await writeJson("pushes.json", pushes);
  console.log(unchanged ? "Data GitHub tidak berubah." : "Data GitHub diperbarui.");
} catch (error) {
  if (!previous) throw error;
  console.log(`::warning::${error.message}. Data valid terakhir (${previous.updatedAt}) tetap dipakai.`);
}
