// MOONFALL DUEL — hand-in program for make.fun "Make the best card game".
// Authored for best-card-game-20261218-0000: copies the static game and its
// screenshots into the output folder and writes the dossier the judge reads,
// using the kit's buildDossier unchanged. Deterministic: same repo in,
// same bytes out, no network, Node standard library only.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });

// The gate's caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse locally what the sealed scorer would refuse after submission.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
console.log("MOONFALL DUEL handed in: game/, screenshots/, dossier.json ->", out);
