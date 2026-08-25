import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ExaClient } from "./exa.js";
import { loadDotEnv } from "./env.js";
import { loadOrPromptIcp } from "./icp.js";
import { researchLeads } from "./research.js";

const skillDir = fileURLToPath(new URL("..", import.meta.url));

export async function run() {
  // Load .env from the current working directory first, then fall back to
  // this package's own directory — works whether you `npm start` here or
  // invoke it as an installed skill from another project.
  await loadDotEnv([`${process.cwd()}/.env`, `${skillDir}.env`]);

  const apiKey = process.env.EXA_API_KEY;
  if (!apiKey) {
    console.error(
      "EXA_API_KEY is not set. Get one at https://exa.ai and put it in a " +
        ".env file (either in your current directory or in this package's).",
    );
    process.exitCode = 1;
    return;
  }

  const icp = await loadOrPromptIcp();
  const exa = new ExaClient(apiKey);

  console.log(`\nICP: ${icp.name}`);
  console.log(`Seeds: ${icp.seeds.length}  Sources: ${icp.sourceGroups.join(", ")}\n`);

  // Search core lives in research.js so the web API can call it too. No caps
  // here: the CLI keeps its original unbounded behaviour.
  const { results, totalCost } = await researchLeads(icp, exa, {
    onProgress: (line) => console.log(`  ${line}`),
  });

  const outDir = join(process.cwd(), "output");
  await mkdir(outDir, { recursive: true });
  const outPath = join(outDir, `leads-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  await writeFile(outPath, JSON.stringify({ icp, totalCost, results }, null, 2));

  console.log(`\n${results.length} unique leads found. Spend: $${totalCost.toFixed(4)}`);
  console.log(`Saved to ${outPath}\n`);

  console.log("Top results:");
  for (const r of results.slice(0, 10)) {
    console.log(`  [${r.source}] ${r.title || "(no title)"}\n    ${r.url}`);
  }
}
