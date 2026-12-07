#!/usr/bin/env node
import * as NodeFSP from "node:fs/promises";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";

const __dirname = NodePath.dirname(NodeURL.fileURLToPath(import.meta.url));
const OUT_FILE = NodePath.resolve(__dirname, "../apps/server/src/skills/skills-index.json");

const REPOS = [
  { owner: "anthropics", repo: "skills", author: "Anthropic", featured: true },
  { owner: "vercel-labs", repo: "agent-skills", author: "Vercel", featured: true },
  { owner: "obra", repo: "superpowers", author: "Obra", featured: true },
  { owner: "openai", repo: "skills", author: "OpenAI", featured: true },
  { owner: "ComposioHQ", repo: "awesome-claude-skills", author: "Composio", featured: true },
  { owner: "sickn33", repo: "antigravity-awesome-skills", author: "Community", featured: false },
  { owner: "huggingface", repo: "skills", author: "Hugging Face", featured: true },
  { owner: "supabase", repo: "agent-skills", author: "Supabase", featured: true },
  { owner: "expo", repo: "skills", author: "Expo", featured: false },
  { owner: "remotion-dev", repo: "skills", author: "Remotion", featured: false },
  { owner: "better-auth", repo: "skills", author: "Better Auth", featured: false },
  { owner: "trailofbits", repo: "skills", author: "Trail of Bits", featured: true },
  { owner: "getsentry", repo: "skills", author: "Sentry", featured: false },
  { owner: "cloudflare", repo: "skills", author: "Cloudflare", featured: false },
  { owner: "callstackincubator", repo: "agent-skills", author: "Callstack", featured: false },
];

const CATEGORY_RULES = [
  {
    category: "token_saving",
    keywords: [
      "token-saving",
      "token saving",
      "token efficiency",
      "context window",
      "context compression",
      "compaction",
      "memory management",
      "cost optimization",
      "prompt caching",
      "subagent-driven",
      "parallel-agents",
      "vercel-optimize",
    ],
  },
  {
    category: "security",
    keywords: [
      "security",
      "vulnerability",
      "pentest",
      "cve",
      "semgrep",
      "fuzz",
      "threat model",
      "oauth",
      "better-auth",
      "trailofbits",
      "exploit",
      "hardening",
      "burpsuite",
      "taint",
      "auditor",
    ],
  },
  {
    category: "law",
    keywords: [
      "legal",
      "law",
      "contract",
      "gdpr",
      "hipaa",
      "soc2",
      "privacy",
      "invoice",
      "tax",
      "accounting",
      "billing",
      "patent",
      "compliance",
    ],
  },
  {
    category: "design",
    keywords: [
      "design",
      "ui",
      "ux",
      "css",
      "tailwind",
      "figma",
      "canvas",
      "algorithmic-art",
      "brand",
      "theme",
      "animation",
      "remotion",
      "video",
      "svg",
      "frontend-design",
      "typography",
      "web-design",
    ],
  },
  {
    category: "docs_writing",
    keywords: [
      "docx",
      "pdf",
      "pptx",
      "xlsx",
      "markdown",
      "readme",
      "changelog",
      "writing",
      "copywriting",
      "coauthoring",
      "internal-comms",
      "documentation",
      "agents-md",
      "prose",
      "spreadsheet",
      "presentation",
    ],
  },
  {
    category: "data_ai",
    keywords: [
      "sql",
      "postgres",
      "supabase",
      "llm",
      "trl",
      "eval",
      "rag",
      "embedding",
      "pytorch",
      "huggingface",
      "dataset",
      "analytics",
      "scraping",
      "apify",
      "machine learning",
      "trackio",
    ],
  },
  {
    category: "software",
    keywords: [
      "code",
      "git",
      "commit",
      "test-driven",
      "tdd",
      "debug",
      "react",
      "nextjs",
      "next.js",
      "python",
      "rust",
      "typescript",
      "api",
      "docker",
      "deploy",
      "mcp",
      "cli",
      "refactor",
      "expo",
      "cloudflare",
      "sentry",
      "linear",
      "vercel",
      "workers",
      "wrangler",
      "devcontainer",
    ],
  },
];

function classifySkill(name, description, subPath) {
  const haystack = `${name} ${description} ${subPath}`.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
      if (re.test(haystack)) {
        return rule.category;
      }
    }
  }
  return "other";
}

function parseFrontmatter(raw, fallbackName) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
  if (!match) {
    return { name: fallbackName, description: "" };
  }
  const fm = match[1];
  const nameMatch = /^name:\s*["']?(.+?)["']?\s*$/m.exec(fm);
  const descMatch = /^description:\s*["']?(.+?)["']?\s*$/m.exec(fm);
  let description = descMatch ? descMatch[1].trim() : "";
  if (description === "|" || description === ">") {
    const blockMatch = /^description:\s*[|>]\s*\r?\n((?:\s+.+\r?\n?)+)/m.exec(fm);
    if (blockMatch) {
      description = blockMatch[1].replace(/\s+/g, " ").trim();
    } else {
      description = "";
    }
  }
  return {
    name: (nameMatch ? nameMatch[1].trim() : fallbackName) || fallbackName,
    description,
  };
}

async function fetchJson(url) {
  const headers = { "User-Agent": "deck-code-skills-indexer" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { "User-Agent": "deck-code-skills-indexer" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function crawlRepo({ owner, repo, author, featured }) {
  const repoFull = `${owner}/${repo}`;
  let branch = "main";
  let treeData;
  try {
    const repoInfo = await fetchJson(`https://api.github.com/repos/${repoFull}`);
    branch = repoInfo.default_branch || "main";
    treeData = await fetchJson(
      `https://api.github.com/repos/${repoFull}/git/trees/${branch}?recursive=1`,
    );
  } catch (err) {
    console.warn(`[skip] ${repoFull}: ${err.message}`);
    return [];
  }

  const allPaths = new Set((treeData.tree || []).map((item) => item.path));
  const skillFiles = (treeData.tree || []).filter(
    (item) => item.type === "blob" && /(^|\/)SKILL\.md$/i.test(item.path),
  );

  console.log(`[found] ${repoFull} (${branch}): ${skillFiles.length} skills`);

  const results = [];
  const BATCH_SIZE = 60;
  for (let i = 0; i < skillFiles.length; i += BATCH_SIZE) {
    if (i > 0 && i % 1200 === 0) {
      console.log(`  ... ${repoFull}: ${i}/${skillFiles.length}`);
    }
    const batch = skillFiles.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map(async (file) => {
        const subPath = file.path.replace(/(^|\/)SKILL\.md$/i, "");
        const fallbackName = subPath.split("/").filter(Boolean).pop() || repo;
        const rawSkillUrl = `https://raw.githubusercontent.com/${repoFull}/${branch}/${file.path}`;
        const sourceUrl = subPath
          ? `https://github.com/${repoFull}/tree/${branch}/${subPath}`
          : `https://github.com/${repoFull}/blob/${branch}/${file.path}`;

        try {
          const raw = await fetchText(rawSkillUrl);
          const { name, description } = parseFrontmatter(raw, fallbackName);
          const prefix = subPath ? `${subPath}/scripts/` : "scripts/";
          const hasScripts = Array.from(allPaths).some((p) => p.startsWith(prefix));
          const category = classifySkill(name, description, subPath);

          return {
            id: `${repoFull}:${subPath || "root"}`.toLowerCase(),
            name,
            description: description.slice(0, 260),
            category,
            author,
            repo: repoFull,
            subPath,
            sourceUrl,
            rawSkillUrl,
            tags: [category, author.toLowerCase()],
            featured,
            hasScripts,
          };
        } catch {
          return null;
        }
      }),
    );
    for (const item of batchResults) {
      if (item) results.push(item);
    }
  }
  return results;
}

async function main() {
  const allSkills = [];
  const seenIds = new Set();

  for (const repoSpec of REPOS) {
    const items = await crawlRepo(repoSpec);
    for (const item of items) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        allSkills.push(item);
      }
    }
  }

  await NodeFSP.mkdir(NodePath.dirname(OUT_FILE), { recursive: true });
  await NodeFSP.writeFile(OUT_FILE, JSON.stringify(allSkills, null, 2) + "\n", "utf8");
  console.log(`\nWrote ${allSkills.length} skills to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
