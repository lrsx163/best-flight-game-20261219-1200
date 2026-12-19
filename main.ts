// Sky Courier hand-in program for Node 22, standard library only.
// It stages the static game plus its four screenshots, asks the vendored
// make.fun library for the judge dossier, and leaves every staged file
// readable by the grader's collector user.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const repositoryRoot = fileURLToPath(new URL(".", import.meta.url));

const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function outputDirectory(): string {
  // The grader provides /output; local dossier checks point this elsewhere.
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function stageGameFiles(out: string): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(repositoryRoot, "game"), join(out, "game"), { recursive: true });
  const stagedShots = join(out, "screenshots");
  mkdirSync(stagedShots, { recursive: true });
  const sourceShots = join(repositoryRoot, "screenshots");
  if (existsSync(sourceShots)) {
    cpSync(sourceShots, stagedShots, { recursive: true });
  }
}

function writeJudgeDossier(out: string): string {
  const dossierPath = join(out, "dossier.json");
  const dossierText = buildDossier(out, dossierCaps);
  writeFileSync(dossierPath, dossierText);
  return dossierPath;
}

function chmodStagedChildren(dir: string): void {
  // Only children are chmodded. The output root can be a root-owned mount
  // point in the grader, where chmod on the root itself fails with EPERM.
  const names = readdirSync(dir).sort();
  for (const name of names) {
    const child = join(dir, name);
    if (statSync(child).isDirectory()) {
      chmodSync(child, 0o755);
      chmodStagedChildren(child);
    } else {
      chmodSync(child, 0o644);
    }
  }
}

function handInSkyCourier(): void {
  const out = outputDirectory();
  stageGameFiles(out);
  const dossierPath = writeJudgeDossier(out);
  chmodStagedChildren(out);
  console.log(`Sky Courier dossier ready: ${dossierPath}`);
}

handInSkyCourier();
