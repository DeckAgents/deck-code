#!/usr/bin/env node
import * as NodeFSP from "node:fs/promises";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";

const __dirname = NodePath.dirname(NodeURL.fileURLToPath(import.meta.url));
const INDEX_FILE = NodePath.resolve(__dirname, "../apps/server/src/skills/skills-index.json");

const TIER1_REPOS = new Set([
  "anthropics/skills",
  "vercel-labs/agent-skills",
  "obra/superpowers",
  "openai/skills",
]);

const TIER2_REPOS = new Set([
  "huggingface/skills",
  "supabase/agent-skills",
  "trailofbits/skills",
  "cloudflare/skills",
  "getsentry/skills",
  "expo/skills",
  "remotion-dev/skills",
  "better-auth/skills",
  "callstackincubator/agent-skills",
]);

const CATEGORY_QUOTAS = {
  software: 22,
  design: 14,
  token_saving: 12,
  security: 12,
  data_ai: 12,
  docs_writing: 10,
  law: 10,
  other: 8,
};

const EXCLUDED_NAMES = new Set([
  "templateskill",
  "academyguide",
  "diagnosingsuperpowers",
  "hatchpet",
  "a2acardlint",
]);

function normalizeName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function scoreSkill(skill) {
  if (EXCLUDED_NAMES.has(normalizeName(skill.name))) return -1000;
  let score = 0;
  if (TIER1_REPOS.has(skill.repo)) score += 100;
  else if (TIER2_REPOS.has(skill.repo)) score += 70;
  else if (skill.repo === "ComposioHQ/awesome-claude-skills") score += 40;
  else score += 10;

  if (skill.featured) score += 15;
  if (skill.description && skill.description.length >= 50) score += 20;
  else if (!skill.description || skill.description.length < 20) score -= 50;

  // Prefer concise, clean names over deeply nested or long slug names
  if (skill.name.length <= 30) score += 5;
  if (skill.subPath && skill.subPath.split("/").length <= 3) score += 5;

  // Penalize noisy/placeholder descriptions
  const descLower = (skill.description || "").toLowerCase();
  if (descLower.includes("todo") || descLower.includes("placeholder")) score -= 40;

  return score;
}

async function main() {
  const raw = await NodeFSP.readFile(INDEX_FILE, "utf8");
  const all = JSON.parse(raw);

  // Deduplicate by normalized name, keeping the highest-scored version
  const bestByName = new Map();
  for (const skill of all) {
    const key = normalizeName(skill.name);
    if (!key) continue;
    const s = scoreSkill(skill);
    const existing = bestByName.get(key);
    if (!existing || s > existing.score) {
      bestByName.set(key, { skill, score: s });
    }
  }

  const byCategory = {};
  for (const cat of Object.keys(CATEGORY_QUOTAS)) {
    byCategory[cat] = [];
  }

  for (const { skill, score } of bestByName.values()) {
    if (byCategory[skill.category]) {
      byCategory[skill.category].push({ skill, score });
    }
  }

  const selected = [];
  for (const [cat, quota] of Object.entries(CATEGORY_QUOTAS)) {
    const pool = byCategory[cat] || [];
    pool.sort((a, b) => b.score - a.score || a.skill.name.localeCompare(b.skill.name));

    // Also cap per-repo inside each category (max 5 from same repo except tier1) so it covers all angles
    const repoCount = new Map();
    const picked = [];
    for (const entry of pool) {
      if (picked.length >= quota) break;
      const r = entry.skill.repo;
      const maxPerRepo = TIER1_REPOS.has(r) ? 8 : 4;
      const count = repoCount.get(r) || 0;
      if (count >= maxPerRepo) continue;
      repoCount.set(r, count + 1);
      picked.push(entry.skill);
    }

    // Backfill if repo cap left us short
    if (picked.length < quota) {
      const pickedIds = new Set(picked.map((p) => p.id));
      for (const entry of pool) {
        if (picked.length >= quota) break;
        if (!pickedIds.has(entry.skill.id)) {
          picked.push(entry.skill);
        }
      }
    }

    selected.push(...picked);
  }

  await NodeFSP.writeFile(INDEX_FILE, JSON.stringify(selected, null, 2) + "\n", "utf8");

  console.log(`Curated ${selected.length} skills into ${INDEX_FILE}\n`);
  for (const cat of Object.keys(CATEGORY_QUOTAS)) {
    const items = selected.filter((s) => s.category === cat);
    console.log(`=== ${cat.toUpperCase()} (${items.length}) ===`);
    items.forEach((s, i) => {
      console.log(`  ${i + 1}. ${s.name} (${s.repo}) — ${s.description.slice(0, 85)}`);
    });
    console.log("");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
