import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

async function listFiles(dir, base) {
  const entries = await readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const out = [];
  for (const e of entries) {
    const full = join(dir, e.name);
    const rel = base ? base + "/" + e.name : e.name;
    if (e.isDirectory()) out.push(...(await listFiles(full, rel)));
    else if (e.isFile()) out.push(rel);
  }
  return out;
}

async function copyTree(srcDir, destDir) {
  const files = await listFiles(srcDir, "");
  for (const rel of files) {
    const dest = join(destDir, rel);
    await mkdir(dirname(dest), { recursive: true });
    await cp(join(srcDir, rel), dest);
  }
}

async function main() {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(join(outDir, "game"), { recursive: true });
  await mkdir(join(outDir, "screenshots"), { recursive: true });
  await copyTree(join(repoRoot, "game"), join(outDir, "game"));
  await copyTree(join(repoRoot, "screenshots"), join(outDir, "screenshots"));
  const dossier = await buildDossier(repoRoot, { text_max_bytes: 163840 });
  await writeFile(join(outDir, "dossier.json"), dossier);
}

await main();
